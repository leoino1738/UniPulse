import base64
import json
import re
from collections import Counter
from datetime import datetime, timezone

from fastapi import HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlmodel import Session, select

from models.course import Course
from models.content import Chunk, CourseMaterial, ProcessingStatus, Summary
from models.tutor import TutorChatMessage, TutorChatSession
from schemas.tutor_schemas import (
    TutorAttachment,
    TutorChatRequest,
    TutorChatResponse,
    TutorCreateSessionRequest,
    TutorSessionDetail,
    TutorSessionMessage,
    TutorSessionSummary,
    TutorSource,
    TutorMessage,
)
from services.document_structure import (
    extract_submission_text_and_structure,
    format_document_structure_for_prompt,
)
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt


class TutorAIResponse(BaseModel):
    answer: str
    suggested_prompts: list[str]


STYLE_GUIDANCE = {
    "helpful": (
        "Default to a teaching mode. Explain the answer step by step, define key terms, "
        "show the reasoning, and include a short recap or example when useful. "
        "Use a calm academic tone and prioritize clarity over brevity."
    ),
    "direct": (
        "Use a compressed answer style. Lead with the final answer immediately, "
        "skip filler, keep explanations short, and only add one short clarification if needed. "
        "Do not add extra teaching unless the user asks for it."
    ),
    "genz": (
        "Use a relaxed conversational tone that feels modern and energetic, but stay precise. "
        "Use simple language, short punchy sentences, and light personality. "
        "Keep the explanation real and helpful, not gimmicky or childish."
    ),
    "socratic": (
        "Do not give the full answer immediately. Start with one or two guiding questions, "
        "then provide a small hint, then a final answer only if the user still needs it. "
        "Push the student to think before you explain."
    ),
}

MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
IMAGE_MIME_TYPES = {"image/png", "image/jpeg", "image/webp", "image/gif"}


class TutorService:
    def __init__(self, db: Session, user_id: int):
        self.db = db
        self.user_id = user_id

    def list_sessions(self, course_id: int) -> list[TutorSessionSummary]:
        course = self._get_course(course_id)
        sessions = self.db.exec(
            select(TutorChatSession)
            .where(
                TutorChatSession.user_id == self.user_id,
                TutorChatSession.course_id == course.id,
            )
            .order_by(TutorChatSession.last_message_at.desc(), TutorChatSession.id.desc())
        ).all()
        return [self._session_summary(session, course) for session in sessions]

    def get_session(self, session_id: int) -> TutorSessionDetail:
        session = self._get_session(session_id)
        course = self._get_course(session.course_id)
        return self._session_detail(session, course)

    def create_session(self, request: TutorCreateSessionRequest) -> TutorSessionDetail:
        course = self._get_course(request.course_id)
        session = self._create_session(
            course_id=course.id,
            title=request.title or self._default_session_title(course.code),
            style=request.style,
        )
        return self._session_detail(session, course)

    def delete_session(self, session_id: int) -> None:
        session = self._get_session(session_id)
        messages = self.db.exec(
            select(TutorChatMessage).where(TutorChatMessage.session_id == session.id)
        ).all()
        for message in messages:
            self.db.delete(message)
        self.db.delete(session)
        self.db.commit()

    def chat(self, request: TutorChatRequest) -> TutorChatResponse:
        course = self._get_course(request.course_id)
        raw_message = request.message.strip()
        user_message = raw_message or "Please analyze the attached file and help me understand it."
        session_title_hint = raw_message or (request.attachment.file_name if request.attachment else user_message)
        attachment_context = None
        attachment_parts: list[dict[str, object]] = []

        if request.attachment:
            attachment_context, attachment_parts = self._prepare_attachment_context(request.attachment)

        session = self._resolve_session(course, request)
        session_history = self._load_session_history(session.id)
        prompt_history = session_history if session_history else request.history
        materials = self._collect_materials(request.course_id, user_message, prompt_history)

        if not materials and not attachment_context:
            answer = (
                f"I do not have any processed materials for {course.code} yet. "
                "Upload slides, PDFs, or lecture recordings first, then I can answer from your course content."
            )
            self._store_exchange(
                session=session,
                user_message=user_message,
                assistant_message=answer,
                sources=[],
                style=request.style,
                session_title_hint=session_title_hint,
            )
            return TutorChatResponse(
                session_id=session.id,
                session_title=session.title,
                course_id=course.id,
                course_code=course.code,
                course_name=course.name,
                style=request.style,
                answer=answer,
                sources=[],
                suggested_prompts=[
                    "Upload lecture slides or notes",
                    "Ask me about a topic from your syllabus",
                    "Show me the first week concepts",
                ],
                used_course_context=False,
            )

        context_text = self._build_context_text(
            course,
            request,
            materials,
            prompt_history,
            attachment_context,
            user_message,
        )
        result = call_ai(
            system_prompt=load_prompt("tutor_system.txt"),
            user_prompt=context_text,
            response_schema=TutorAIResponse,
            model=MODELS["fast"],
            max_tokens_key="summary",
            attachments=attachment_parts or None,
        )

        sources = [
            TutorSource(
                material_id=item["material"].id,
                title=item["material"].title,
                file_type=item["material"].type.value,
                excerpt=item["excerpt"],
            )
            for item in materials
        ]
        self._store_exchange(
            session=session,
            user_message=user_message,
            assistant_message=result.answer.strip(),
            sources=sources,
            style=request.style,
            session_title_hint=session_title_hint,
        )

        return TutorChatResponse(
            session_id=session.id,
            session_title=session.title,
            course_id=course.id,
            course_code=course.code,
            course_name=course.name,
            style=request.style,
            answer=result.answer.strip(),
            sources=sources,
            suggested_prompts=result.suggested_prompts[:3],
            used_course_context=bool(materials),
        )

    def _get_course(self, course_id: int) -> Course:
        course = self.db.get(Course, course_id)
        if not course or course.owner_id != self.user_id:
            raise HTTPException(status_code=404, detail="Course not found")
        return course

    def _get_session(self, session_id: int) -> TutorChatSession:
        session = self.db.get(TutorChatSession, session_id)
        if not session or session.user_id != self.user_id:
            raise HTTPException(status_code=404, detail="Tutor session not found")
        return session

    def _create_session(self, course_id: int, title: str, style: str) -> TutorChatSession:
        session = TutorChatSession(
            user_id=self.user_id,
            course_id=course_id,
            title=title,
            style=style,
        )
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def _resolve_session(self, course: Course, request: TutorChatRequest) -> TutorChatSession:
        if request.session_id is not None:
            session = self._get_session(request.session_id)
            if session.course_id != course.id:
                raise HTTPException(status_code=404, detail="Tutor session not found")
            return session

        latest_session = self.db.exec(
            select(TutorChatSession)
            .where(
                TutorChatSession.user_id == self.user_id,
                TutorChatSession.course_id == course.id,
            )
            .order_by(TutorChatSession.last_message_at.desc(), TutorChatSession.id.desc())
        ).first()
        if latest_session:
            return latest_session

        return self._create_session(
            course_id=course.id,
            title=self._default_session_title(course.code),
            style=request.style,
        )

    def _default_session_title(self, course_code: str) -> str:
        return f"{course_code} chat"

    def _session_summary(self, session: TutorChatSession, course: Course) -> TutorSessionSummary:
        return TutorSessionSummary(
            id=session.id,
            course_id=course.id,
            course_code=course.code,
            course_name=course.name,
            title=session.title,
            style=session.style if session.style in {"helpful", "direct", "genz", "socratic"} else "helpful",
            created_at=session.created_at,
            updated_at=session.updated_at,
            last_message_at=session.last_message_at,
            message_count=self._message_count(session.id),
        )

    def _session_detail(self, session: TutorChatSession, course: Course) -> TutorSessionDetail:
        messages = self._load_session_messages(session.id)
        summary = self._session_summary(session, course)
        return TutorSessionDetail(
            **summary.model_dump(),
            messages=[
                TutorSessionMessage(
                    role=message.role,  # type: ignore[arg-type]
                    content=message.content,
                    sources=self._decode_sources(message.sources_json),
                    created_at=message.created_at,
                )
                for message in messages
            ],
        )

    def _load_session_messages(self, session_id: int) -> list[TutorChatMessage]:
        return self.db.exec(
            select(TutorChatMessage)
            .where(TutorChatMessage.session_id == session_id)
            .order_by(TutorChatMessage.created_at.asc(), TutorChatMessage.id.asc())
        ).all()

    def _load_session_history(self, session_id: int) -> list[TutorMessage]:
        return [
            TutorMessage(role=message.role, content=message.content)
            for message in self._load_session_messages(session_id)
        ]

    def _message_count(self, session_id: int) -> int:
        return self.db.exec(
            select(func.count()).select_from(TutorChatMessage).where(TutorChatMessage.session_id == session_id)
        ).one()

    def _decode_sources(self, raw_sources: str | None) -> list[TutorSource]:
        if not raw_sources:
            return []
        try:
            payload = json.loads(raw_sources)
        except json.JSONDecodeError:
            return []
        sources: list[TutorSource] = []
        for item in payload if isinstance(payload, list) else []:
            if isinstance(item, dict):
                try:
                    sources.append(TutorSource(**item))
                except Exception:
                    continue
        return sources

    def _store_exchange(
        self,
        session: TutorChatSession,
        user_message: str,
        assistant_message: str,
        sources: list[TutorSource],
        style: str,
        session_title_hint: str | None = None,
    ) -> None:
        now = datetime.now(timezone.utc)
        if session.title == self._default_session_title(self._get_course(session.course_id).code):
            session.title = self._derive_session_title(session_title_hint or user_message)
        session.style = style
        session.updated_at = now
        session.last_message_at = now
        self.db.add(
            TutorChatMessage(
                session_id=session.id,
                role="user",
                content=user_message,
                sources_json=None,
            )
        )
        self.db.add(
            TutorChatMessage(
                session_id=session.id,
                role="assistant",
                content=assistant_message,
                sources_json=json.dumps([source.model_dump() for source in sources]),
            )
        )
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)

    def _derive_session_title(self, message: str) -> str:
        cleaned = " ".join(message.split())
        if not cleaned:
            return "New chat"
        return cleaned[:48].rstrip(" ,.;:!?") or "New chat"

    def _collect_materials(self, course_id: int, message: str, history: list) -> list[dict]:
        materials = self.db.exec(
            select(CourseMaterial)
            .where(
                CourseMaterial.course_id == course_id,
                CourseMaterial.processing_status == ProcessingStatus.COMPLETED,
            )
            .order_by(CourseMaterial.updated_at.desc())
        ).all()

        if not materials:
            return []

        query = self._build_query(message, history)
        scored: list[tuple[int, CourseMaterial, str]] = []
        for material in materials:
            summary = self.db.exec(
                select(Summary).where(Summary.material_id == material.id)
            ).first()
            chunks = self.db.exec(
                select(Chunk)
                .where(Chunk.material_id == material.id)
                .order_by(Chunk.order_index)
            ).all()
            transcript_text = material.extracted_text or ""
            chunk_text = "\n".join(chunk.content for chunk in chunks[:2])
            combined = " ".join(
                part for part in [
                    material.title,
                    material.type.value,
                    summary.content if summary else "",
                    transcript_text,
                    chunk_text,
                ]
                if part
            ).lower()
            score = self._score_query(query, combined)
            excerpt = self._pick_excerpt(summary.content if summary else "", transcript_text, chunk_text)
            scored.append((score, material, excerpt))

        scored.sort(key=lambda item: (item[0], item[1].updated_at), reverse=True)
        top = scored[:4]
        if top and top[0][0] == 0:
            top = scored[:3]

        return [{"material": material, "excerpt": excerpt} for _, material, excerpt in top]

    def _build_query(self, message: str, history: list) -> str:
        parts = [message]
        for item in history[-6:]:
            parts.append(getattr(item, "content", ""))
        return " ".join(parts)

    def _score_query(self, query: str, combined: str) -> int:
        tokens = [t for t in re.findall(r"[a-z0-9]+", query.lower()) if len(t) > 2]
        if not tokens:
            return 0
        counts = Counter(combined.split())
        score = 0
        for token in set(tokens):
            if token in combined:
                score += 2
            score += counts.get(token, 0)
        return score

    def _pick_excerpt(self, summary: str, transcript_text: str, chunk_text: str) -> str | None:
        for text in (summary, chunk_text, transcript_text):
            if text:
                cleaned = " ".join(text.split())
                return cleaned[:240]
        return None

    def _build_context_text(
        self,
        course: Course,
        request: TutorChatRequest,
        materials: list[dict],
        history: list[TutorMessage],
        attachment_context: str | None = None,
        user_message: str | None = None,
    ) -> str:
        history_lines = []
        for item in history[-6:]:
            history_lines.append(f"{item.role.upper()}: {item.content}")

        source_blocks = []
        for idx, item in enumerate(materials, start=1):
            material = item["material"]
            summary = self.db.exec(
                select(Summary).where(Summary.material_id == material.id)
            ).first()
            chunks = self.db.exec(
                select(Chunk)
                .where(Chunk.material_id == material.id)
                .order_by(Chunk.order_index)
            ).all()
            chunk_excerpt = "\n".join(chunk.content for chunk in chunks[:2])
            source_blocks.append(
                f"Source {idx}: {material.title} [{material.type.value}]\n"
                f"Summary: {summary.content if summary else 'No summary available.'}\n"
                f"Excerpt: {item['excerpt'] or 'No excerpt available.'}\n"
                f"Chunk notes: {chunk_excerpt[:500] if chunk_excerpt else 'No chunk notes available.'}"
            )

        style_hint = STYLE_GUIDANCE.get(request.style, STYLE_GUIDANCE["helpful"])
        attachment_section = (
            f"Attachment context:\n{attachment_context}\n"
            if attachment_context
            else "No attachment provided.\n"
        )
        return f"""You are the UniPulse AI Tutor for {course.code} - {course.name}.
Style: {request.style}
Style guidance: {style_hint}

Rules:
- Follow the selected style strongly. The style should change the structure, length, and tone of the answer.
- Use only the provided course context when possible.
- If an attachment is provided, use it directly as part of the answer context.
- If the context is insufficient, say what is missing and answer cautiously.
- Do not invent course facts.
- Keep the answer practical and student-friendly.
- If the style is "helpful", explain step by step with a recap.
- If the style is "direct", answer first and keep it short.
- If the style is "genz", sound conversational and relaxed while staying accurate.
- If the style is "socratic", ask guiding questions before giving the answer.
- Return valid JSON with keys: answer, suggested_prompts.
- suggested_prompts must contain exactly 3 concise follow-up prompts.
- Do not ignore the requested style even if the question is simple.
- If the style and the question conflict, still preserve the style and keep the answer grounded.

        Conversation:
{chr(10).join(history_lines) if history_lines else 'No prior conversation.'}

        Student question:
{user_message or request.message}

Course context:
{chr(10).join(source_blocks)}

{attachment_section}
"""

    def _prepare_attachment_context(self, attachment: TutorAttachment) -> tuple[str, list[dict[str, object]]]:
        try:
            raw_bytes = base64.b64decode(attachment.data_base64, validate=True)
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Invalid attachment data.") from exc

        if len(raw_bytes) > MAX_ATTACHMENT_BYTES:
            raise HTTPException(status_code=400, detail="Attachment exceeds 10MB limit")

        if attachment.mime_type in IMAGE_MIME_TYPES or attachment.mime_type.startswith("image/"):
            data_url = f"data:{attachment.mime_type};base64,{attachment.data_base64}"
            attachment_context = (
                f"Attachment file: {attachment.file_name} ({attachment.mime_type})\n"
                "The user attached an image. Inspect it directly and answer the question about what it shows."
            )
            attachment_parts = [
                {
                    "type": "image_url",
                    "image_url": {"url": data_url},
                }
            ]
            return attachment_context, attachment_parts

        try:
            text_content, structure = extract_submission_text_and_structure(raw_bytes, attachment.file_name)
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Could not read the attachment.") from exc

        if not text_content.strip():
            raise HTTPException(status_code=400, detail="Attachment does not contain readable text.")

        attachment_context = (
            f"Attachment file: {attachment.file_name} ({attachment.mime_type})\n"
            f"Attachment text:\n{text_content[:8000]}\n"
            f"Attachment structure:\n{format_document_structure_for_prompt(structure)}"
        )
        return attachment_context, []

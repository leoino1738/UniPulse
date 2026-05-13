import re
from collections import Counter

from fastapi import HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from models.course import Course
from models.content import Chunk, CourseMaterial, ProcessingStatus, Summary
from schemas.tutor_schemas import TutorChatRequest, TutorChatResponse, TutorSource
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt


class TutorAIResponse(BaseModel):
    answer: str
    suggested_prompts: list[str]


STYLE_GUIDANCE = {
    "helpful": "Be thorough, structured, and supportive. Explain concepts clearly and build intuition.",
    "direct": "Be concise and direct. Answer the question without extra filler.",
    "genz": "Use a friendly modern tone, but stay accurate and grounded.",
    "socratic": "Guide the student with questions first, then small hints, then the answer if needed.",
}


class TutorService:
    def __init__(self, db: Session, user_id: int):
        self.db = db
        self.user_id = user_id

    def chat(self, request: TutorChatRequest) -> TutorChatResponse:
        course = self._get_course(request.course_id)
        materials = self._collect_materials(request.course_id, request.message, request.history)

        if not materials:
            return TutorChatResponse(
                course_id=course.id,
                course_code=course.code,
                course_name=course.name,
                style=request.style,
                answer=(
                    f"I do not have any processed materials for {course.code} yet. "
                    "Upload slides, PDFs, or lecture recordings first, then I can answer from your course content."
                ),
                sources=[],
                suggested_prompts=[
                    "Upload lecture slides or notes",
                    "Ask me about a topic from your syllabus",
                    "Show me the first week concepts",
                ],
                used_course_context=False,
            )

        context_text = self._build_context_text(course, request, materials)
        result = call_ai(
            system_prompt=load_prompt("tutor_system.txt"),
            user_prompt=context_text,
            response_schema=TutorAIResponse,
            model=MODELS["fast"],
            max_tokens_key="summary",
        )

        return TutorChatResponse(
            course_id=course.id,
            course_code=course.code,
            course_name=course.name,
            style=request.style,
            answer=result.answer.strip(),
            sources=[
                TutorSource(
                    material_id=item["material"].id,
                    title=item["material"].title,
                    file_type=item["material"].type.value,
                    excerpt=item["excerpt"],
                )
                for item in materials
            ],
            suggested_prompts=result.suggested_prompts[:3],
            used_course_context=True,
        )

    def _get_course(self, course_id: int) -> Course:
        course = self.db.get(Course, course_id)
        if not course or course.owner_id != self.user_id:
            raise HTTPException(status_code=404, detail="Course not found")
        return course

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

    def _build_context_text(self, course: Course, request: TutorChatRequest, materials: list[dict]) -> str:
        history_lines = []
        for item in request.history[-6:]:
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
        return f"""You are the UniPulse AI Tutor for {course.code} - {course.name}.
Style: {request.style}
Style guidance: {style_hint}

Rules:
- Use only the provided course context when possible.
- If the context is insufficient, say what is missing and answer cautiously.
- Do not invent course facts.
- Keep the answer practical and student-friendly.
- Return valid JSON with keys: answer, suggested_prompts.
- suggested_prompts must contain exactly 3 concise follow-up prompts.

Conversation:
{chr(10).join(history_lines) if history_lines else 'No prior conversation.'}

Student question:
{request.message}

Course context:
{chr(10).join(source_blocks)}
"""

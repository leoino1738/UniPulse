from fastapi import HTTPException
from sqlmodel import Session, select

from models.content import CourseMaterial, MaterialType, ProcessingStatus, Summary
from workers.processing_worker import enqueue_processing


class ContentService:
    def __init__(self, db: Session):
        self.db = db

    async def upload(
        self,
        file_bytes: bytes,
        filename: str,
        content_type: str,
        course_id: int,
        unit_id: int | None,
        title: str,
        material_type: MaterialType,
        file_size_bytes: int,
        user_id: int,
        user_email: str,
    ) -> CourseMaterial:
        from services.storage_service import StorageService
        from models.course import Course

        course = self.db.get(Course, course_id)
        if not course:
            raise HTTPException(status_code=404, detail="Course not found")

        course_name = course.name.replace(" ", "_")
        sanitized_email = user_email.replace("@", "_")
        storage_key = (
            f"Users/{sanitized_email}/Courses/{course_name}/material/{filename}"
        )

        storage = StorageService()
        file_url = storage.upload_file(
            file_bytes,
            key=storage_key,
            content_type=content_type,
        )

        material = CourseMaterial(
            course_id=course_id,
            unit_id=unit_id,
            title=title,
            type=material_type,
            file_url=file_url,
            file_size_bytes=file_size_bytes,
            processing_status=ProcessingStatus.PENDING,
        )
        self.db.add(material)
        self.db.commit()
        self.db.refresh(material)
        enqueue_processing(material.id)
        return material

    def get_status(self, material_id: int) -> dict:
        material = self.db.get(CourseMaterial, material_id)
        if not material:
            raise HTTPException(status_code=404, detail="Material not found")
        return {
            "id": material.id,
            "title": material.title,
            "processing_status": material.processing_status,
            "file_type": material.type,
            "created_at": material.created_at,
            "updated_at": material.updated_at,
            "error_message": material.error_message,
        }

    def get_processing_status(self, material_id: int) -> dict:
        """Queue-style processing status used by the /queue status endpoint."""
        material = self.db.get(CourseMaterial, material_id)
        if not material:
            raise HTTPException(status_code=404, detail="Material not found")
        return {
            "material_id": material.id,
            "status": material.processing_status,
            "stage": material.error_message
            if material.processing_status == "processing"
            else None,
            "error": material.error_message
            if material.processing_status == "failed"
            else None,
        }

    def get_course_materials(self, course_id: int) -> list[dict]:
        statement = select(CourseMaterial).where(CourseMaterial.course_id == course_id)
        materials = self.db.exec(statement).all()
        return [
            {
                "id": m.id,
                "title": m.title,
                "processing_status": m.processing_status,
                "file_type": m.type,
                "created_at": m.created_at,
                "updated_at": m.updated_at,
                "error_message": m.error_message,
            }
            for m in materials
        ]

    def get_summary(self, material_id: int) -> Summary:
        material = self.db.get(CourseMaterial, material_id)
        if not material:
            raise HTTPException(status_code=404, detail="Material not found")
        summary = self.db.get(Summary, material_id)
        if not summary:
            raise HTTPException(status_code=404, detail="Summary not yet generated")
        return summary

    def generate_summary(self, material_id: int) -> Summary:
        """Generate AI summary for a material. Returns existing if already generated."""
        material = self.db.get(CourseMaterial, material_id)
        if not material:
            raise HTTPException(status_code=404, detail="Material not found")

        # Return cached summary if exists
        from sqlmodel import select

        existing = self.db.exec(
            select(Summary).where(Summary.material_id == material_id)
        ).first()
        if existing:
            return existing

        if not material.extracted_text:
            raise HTTPException(
                status_code=400, detail="Material text not yet extracted"
            )

        from services.ai.base_ai_service import call_ai, load_prompt
        from services.ai.ai_config import MODELS
        from pydantic import BaseModel
        from typing import List

        class SummaryResult(BaseModel):
            summary: str
            key_concepts: List[str]
            difficulty: str

        user_prompt = f"""Summarise this lecture content for a university student:

{material.extracted_text[:6000]}"""

        result = call_ai(
            system_prompt=load_prompt("summariser_system.txt"),
            user_prompt=user_prompt,
            response_schema=SummaryResult,
            model=MODELS["fast"],
            max_tokens_key="feedback",
        )

        import json

        # Safeguard the spec's <500-word executive-summary limit even if the
        # model overruns: keep the first 500 words.
        words = result.summary.split()
        summary_text = " ".join(words[:500]) if len(words) > 500 else result.summary

        summary = Summary(
            material_id=material_id,
            content=summary_text,
            key_concepts=json.dumps(result.key_concepts),
        )
        self.db.add(summary)
        self.db.commit()
        self.db.refresh(summary)
        return summary

    def get_topics(self, material_id: int) -> list:
        """Return a material's extracted topics ordered by start time."""
        from models.content import Topic

        return self.db.exec(
            select(Topic)
            .where(Topic.material_id == material_id)
            .order_by(Topic.start_time)
        ).all()

    def get_transcript(self, material_id: int) -> dict:
        """Return a material's transcript with ordered segments."""
        from models.content import Transcript, TranscriptSegment

        transcript = self.db.exec(
            select(Transcript).where(Transcript.material_id == material_id)
        ).first()
        if not transcript:
            raise HTTPException(status_code=404, detail="Transcript not found")

        segments = self.db.exec(
            select(TranscriptSegment)
            .where(TranscriptSegment.transcript_id == transcript.id)
            .order_by(TranscriptSegment.index)
        ).all()
        return {
            "transcript_id": transcript.id,
            "content": transcript.content,
            "language": transcript.language,
            "segments": [
                {
                    "index": s.index,
                    "start_time": s.start_time,
                    "end_time": s.end_time,
                    "text": s.text,
                }
                for s in segments
            ],
        }

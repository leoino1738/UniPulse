import asyncio
import re

from fastapi import HTTPException
from sqlmodel import Session, select

from models.content import CourseMaterial, MaterialType, ProcessingStatus, Summary
from workers.processing_worker import enqueue_processing


def _safe_path_segment(value: str) -> str:
    """Normalize a string for use as a Storage path segment."""
    return re.sub(r"[^\w.\-]", "_", value)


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
    ) -> CourseMaterial:
        from models.course import Course
        from models.user import User
        from services.storage_service import StorageService

        user = self.db.get(User, user_id)
        course = self.db.get(Course, course_id)
        if not user or not course:
            raise HTTPException(status_code=404, detail="User or course not found")

        email_seg = _safe_path_segment(user.email)
        course_seg = _safe_path_segment(course.name)
        file_seg = _safe_path_segment(filename)
        storage_key = f"Users/{email_seg}/Courses/{course_seg}/material/{file_seg}"

        storage = StorageService()
        file_url = await asyncio.to_thread(
            storage.upload_file,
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

    def get_course_materials(self, course_id: int) -> list[dict]:
        statement = select(CourseMaterial).where(
            CourseMaterial.course_id == course_id
        )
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

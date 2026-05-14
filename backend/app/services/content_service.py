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
        course_name = course.name.replace(" ", "_") if course else str(course_id)
        sanitized_email = user_email.replace("@", "_")
        storage = StorageService()
        file_url = storage.upload_file(
            file_bytes,
            key=f"Users/{sanitized_email}/Courses/{course_name}/material/{filename}",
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

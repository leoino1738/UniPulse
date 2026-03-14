from fastapi import HTTPException, UploadFile
from sqlmodel import Session

from models.content import CourseMaterial, MaterialType, ProcessingStatus, Summary
from workers.processing_worker import enqueue_processing


class ContentService:
    def __init__(self, db: Session):
        self.db = db

    async def upload(
        self,
        file: UploadFile,
        course_id: int,
        unit_id: int | None,
        title: str,
        material_type: MaterialType,
        user_id: int,
    ) -> CourseMaterial:
        # TODO: upload file bytes to DigitalOcean Spaces via storage_service
        file_url = f"pending/{file.filename}"

        material = CourseMaterial(
            course_id=course_id,
            unit_id=unit_id,
            title=title,
            type=material_type,
            file_url=file_url,
            processing_status=ProcessingStatus.PENDING,
        )
        self.db.add(material)
        self.db.commit()
        self.db.refresh(material)

        enqueue_processing(material.id)
        return material

    def get_status(self, material_id: int) -> CourseMaterial:
        material = self.db.get(CourseMaterial, material_id)
        if not material:
            raise HTTPException(status_code=404, detail="Material not found")
        return material

    def get_summary(self, material_id: int) -> Summary:
        material = self.db.get(CourseMaterial, material_id)
        if not material:
            raise HTTPException(status_code=404, detail="Material not found")
        summary = self.db.get(Summary, material_id)
        if not summary:
            raise HTTPException(status_code=404, detail="Summary not yet generated")
        return summary

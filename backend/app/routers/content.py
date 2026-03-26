from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlmodel import Session

from models.base import get_session
from models.content import MaterialType
from models.user import User
from schemas.content_schemas import (
    MaterialStatusResponse,
    MaterialUploadResponse,
    SummaryResponse,
)
from services.auth_service import get_current_user
from services.content_service import ContentService

router = APIRouter()

MAX_FILE_SIZE = 500 * 1024 * 1024  # 500MB


@router.post("/upload", response_model=MaterialUploadResponse, status_code=201)
async def upload_material(
    course_id: Annotated[int, Form()],
    unit_id: Annotated[int | None, Form()] = None,
    title: Annotated[str, Form()] = "",
    material_type: Annotated[MaterialType, Form()] = MaterialType.PDF,
    file: UploadFile = File(...),
    current_user: Annotated[User, Depends(get_current_user)] = None,
    db: Annotated[Session, Depends(get_session)] = None,
):
    return await ContentService(db).upload(
        file=file,
        course_id=course_id,
        unit_id=unit_id,
        title=title or file.filename,
        material_type=material_type,
        user_id=current_user.id,
    )


@router.get("/{material_id}/status", response_model=MaterialStatusResponse)
async def get_processing_status(
    material_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ContentService(db).get_status(material_id)


@router.get("/{material_id}/summary", response_model=SummaryResponse)
async def get_summary(
    material_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ContentService(db).get_summary(material_id)

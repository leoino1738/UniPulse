from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlmodel import Session

from models.base import get_session
from models.content import MaterialType
from models.user import User
from schemas.content_schemas import (
    CourseMaterialsResponse,
    MaterialStatusResponse,
    MaterialUploadResponse,
    SummaryResponse,
)
from services.auth_service import get_current_user
from services.content_service import ContentService

router = APIRouter()

MAX_FILE_SIZE = 500 * 1024 * 1024  # 500MB

ALLOWED_TYPES = {
    "application/pdf": MaterialType.PDF,
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": MaterialType.SLIDES,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": MaterialType.DOCX,
    "audio/mpeg": MaterialType.LECTURE_RECORDING,
    "audio/wav": MaterialType.LECTURE_RECORDING,
    "video/mp4": MaterialType.LECTURE_RECORDING,
    "image/png": MaterialType.IMAGE,
    "image/jpeg": MaterialType.IMAGE,
    "image/jpg": MaterialType.IMAGE,
    "image/webp": MaterialType.IMAGE,
}


@router.post("/upload", response_model=MaterialUploadResponse, status_code=201)
async def upload_material(
    course_id: Annotated[int, Form()],
    unit_id: Annotated[int | None, Form()] = None,
    title: Annotated[str, Form()] = "",
    file: UploadFile = File(...),
    current_user: Annotated[User, Depends(get_current_user)] = None,
    db: Annotated[Session, Depends(get_session)] = None,
):
    # Validate file type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type '{file.content_type}' not allowed. "
                   f"Accepted: PDF, PPTX, DOCX, images (PNG/JPG/WEBP), MP3, MP4, WAV",
        )

    # Validate file size
    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File exceeds 500MB limit",
        )

    return await ContentService(db).upload(
        file_bytes=file_bytes,
        filename=file.filename,
        content_type=file.content_type,
        course_id=course_id,
        unit_id=unit_id,
        title=title or file.filename,
        material_type=ALLOWED_TYPES[file.content_type],
        file_size_bytes=len(file_bytes),
        user_id=current_user.id,
        user_email=current_user.email,
    )


@router.get("/{material_id}/status", response_model=MaterialStatusResponse)
async def get_processing_status(
    material_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ContentService(db).get_status(material_id)


@router.get(
    "/course/{course_id}",
    response_model=list[CourseMaterialsResponse],
)
async def get_course_materials(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ContentService(db).get_course_materials(course_id)


@router.get("/{material_id}/summary", response_model=SummaryResponse)
async def get_summary(
    material_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ContentService(db).get_summary(material_id)


@router.get("/{material_id}/topics")
async def get_topics(
    material_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    from models.content import Topic
    from sqlmodel import select
    topics = db.exec(
        select(Topic).where(Topic.material_id == material_id).order_by(Topic.start_time)
    ).all()
    return topics


@router.get("/{material_id}/transcript")
async def get_transcript(
    material_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    from models.content import Transcript, TranscriptSegment
    from sqlmodel import select
    transcript = db.exec(
        select(Transcript).where(Transcript.material_id == material_id)
    ).first()
    if not transcript:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Transcript not found")
    segments = db.exec(
        select(TranscriptSegment)
        .where(TranscriptSegment.transcript_id == transcript.id)
        .order_by(TranscriptSegment.index)
    ).all()
    return {
        "transcript_id": transcript.id,
        "content": transcript.content,
        "language": transcript.language,
        "segments": [
            {"index": s.index, "start_time": s.start_time, "end_time": s.end_time, "text": s.text}
            for s in segments
        ]
    }

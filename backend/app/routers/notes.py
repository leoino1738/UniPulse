from typing import Annotated, List

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.notes_schemas import (
    AllNotesListItem,
    CourseNotesUnitGroup,
    NotesGenerateRequest,
    NotesPatchRequest,
    NotesResponse,
)
from services.auth_service import get_current_user
from services.notes_service import NotesService

router = APIRouter()


@router.post("/generate", response_model=NotesResponse)
async def generate_notes(
    request: NotesGenerateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return NotesService(db).generate(request.course_id, request.material_id)


# IMPORTANT: /all must be declared before /course/{course_id} to prevent the
# FastAPI router from matching "all" as a course id.
@router.get("/all", response_model=List[AllNotesListItem])
async def get_all_notes(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return NotesService(db).get_all_for_user(current_user.id)


@router.get("/course/{course_id}", response_model=List[CourseNotesUnitGroup])
async def get_course_notes(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return NotesService(db).get_for_course(course_id)


@router.patch("/{material_id}", response_model=NotesResponse)
async def patch_notes(
    material_id: int,
    request: NotesPatchRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    service = NotesService(db)
    material = service._fetch_material_for_user(material_id, current_user.id)
    return service.patch(material_id, material.course_id, request.user_content)


@router.post("/{material_id}/reset", response_model=NotesResponse)
async def reset_notes(
    material_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    service = NotesService(db)
    material = service._fetch_material_for_user(material_id, current_user.id)
    return service.reset(material_id, material.course_id)

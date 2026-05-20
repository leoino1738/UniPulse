from typing import Annotated, List

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.notes_schemas import CourseNotesListItem, NotesGenerateRequest, NotesResponse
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


@router.get("/course/{course_id}", response_model=List[CourseNotesListItem])
async def get_course_notes(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return NotesService(db).get_for_course(course_id)

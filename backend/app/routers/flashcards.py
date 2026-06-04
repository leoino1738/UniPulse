from typing import Annotated, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlmodel import Session

from models.base import get_session
from models.user import User
from services.auth_service import get_current_user
from services.flashcard_service import FlashcardService

router = APIRouter()


class FlashcardGenerateRequest(BaseModel):
    course_id: int
    material_id: int
    count: int = 15


@router.post("/generate", status_code=201)
async def generate_flashcards(
    body: FlashcardGenerateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return FlashcardService(db).generate_from_material(
        user_id=current_user.id,
        course_id=body.course_id,
        material_id=body.material_id,
        count=body.count,
    )


@router.get("/")
async def list_flashcard_sets(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
    course_id: Optional[int] = None,
):
    return FlashcardService(db).list_sets(current_user.id, course_id)


@router.get("/{set_id}")
async def get_flashcard_set(
    set_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return FlashcardService(db).get_set(set_id, current_user.id)


@router.delete("/{set_id}", status_code=204)
async def delete_flashcard_set(
    set_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    FlashcardService(db).delete_set(set_id, current_user.id)

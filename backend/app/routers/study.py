from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.question_schemas import (
    AttemptRequest,
    AttemptResponse,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
)
from services.auth_service import get_current_user
from services.question_service import QuestionService

router = APIRouter()


@router.post("/questions/generate", response_model=QuestionGenerationResponse)
async def generate_questions(
    request: QuestionGenerationRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    result = QuestionService(db).generate(request, user_id=current_user.id)
    return QuestionGenerationResponse(questions=result, count=len(result))


@router.post("/questions/attempt", response_model=AttemptResponse)
async def submit_attempt(
    request: AttemptRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return QuestionService(db).submit_attempt(request, user_id=current_user.id)


@router.get("/questions/{course_id}", response_model=QuestionGenerationResponse)
async def list_questions(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    result = QuestionService(db).list_by_course(course_id)
    return QuestionGenerationResponse(questions=result, count=len(result))

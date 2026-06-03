from typing import Annotated
from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlmodel import Session
from models.base import get_session
from models.user import User
from services.auth_service import get_current_user
from services.feedback_service import FeedbackService
from schemas.feedback_schemas import (
    FeedbackAllItem,
    FeedbackResponse,
    FeedbackHistoryResponse,
)

router = APIRouter()


@router.post("/submit", status_code=201)
async def submit_assignment(
    course_id: Annotated[int, Form()],
    title: Annotated[str, Form()],
    file: UploadFile = File(None),
    text_content: Annotated[str | None, Form()] = None,
    rubric: Annotated[str | None, Form()] = None,
    current_user: Annotated[User, Depends(get_current_user)] = None,
    db: Annotated[Session, Depends(get_session)] = None,
):
    return await FeedbackService(db).submit(
        course_id=course_id,
        title=title,
        file=file,
        text_content=text_content,
        user_id=current_user.id,
        rubric=rubric,
    )


@router.get("/all", response_model=list[FeedbackAllItem])
async def list_all_submissions(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return FeedbackService(db).list_all_for_user(current_user.id)


@router.get("/{submission_id}", response_model=FeedbackResponse)
async def get_feedback(
    submission_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return FeedbackService(db).get_feedback(submission_id, user_id=current_user.id)


@router.get("/history/{course_id}", response_model=FeedbackHistoryResponse)
async def feedback_history(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return FeedbackService(db).list_by_course(course_id, user_id=current_user.id)

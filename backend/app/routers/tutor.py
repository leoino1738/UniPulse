from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.tutor_schemas import (
    TutorChatRequest,
    TutorChatResponse,
    TutorCreateSessionRequest,
    TutorSessionDetail,
    TutorSessionSummary,
)
from services.auth_service import get_current_user
from services.tutor_service import TutorService

router = APIRouter()


@router.post("/chat", response_model=TutorChatResponse)
async def tutor_chat(
    request: TutorChatRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return TutorService(db, current_user.id).chat(request)


@router.get("/sessions", response_model=list[TutorSessionSummary])
async def tutor_sessions(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return TutorService(db, current_user.id).list_sessions(course_id)


@router.get("/sessions/{session_id}", response_model=TutorSessionDetail)
async def tutor_session_detail(
    session_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return TutorService(db, current_user.id).get_session(session_id)


@router.post("/sessions", response_model=TutorSessionDetail, status_code=201)
async def tutor_session_create(
    request: TutorCreateSessionRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return TutorService(db, current_user.id).create_session(request)


@router.delete("/sessions/{session_id}", status_code=204)
async def tutor_session_delete(
    session_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    TutorService(db, current_user.id).delete_session(session_id)
    return None

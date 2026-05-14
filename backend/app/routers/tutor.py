from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.tutor_schemas import TutorChatRequest, TutorChatResponse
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

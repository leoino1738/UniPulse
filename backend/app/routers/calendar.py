from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.calendar_schemas import CalendarEventCreate, CalendarEventResponse
from services.auth_service import get_current_user
from services.calendar_service import CalendarService

router = APIRouter()


@router.get("/", response_model=list[CalendarEventResponse])
async def list_events(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return CalendarService(db).list_events(current_user.id)


@router.post("/", response_model=CalendarEventResponse, status_code=201)
async def create_event(
    request: CalendarEventCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return CalendarService(db).create_event(request, current_user.id)


@router.delete("/{event_id}", status_code=204)
async def delete_event(
    event_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    CalendarService(db).delete_event(event_id, current_user.id)

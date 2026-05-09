from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from models.base import get_session
from models.calendar import CalendarEvent
from models.user import User
from schemas.calendar_schemas import CalendarEventCreate, CalendarEventResponse
from services.auth_service import get_current_user

router = APIRouter()


@router.get("/", response_model=list[CalendarEventResponse])
async def list_events(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    events = db.exec(
        select(CalendarEvent).where(CalendarEvent.user_id == current_user.id)
    ).all()
    return events


@router.post("/", response_model=CalendarEventResponse, status_code=201)
async def create_event(
    request: CalendarEventCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    event = CalendarEvent(
        user_id=current_user.id,
        title=request.title,
        event_type=request.event_type,
        date=request.date,
        end_date=request.end_date,
        all_day=request.all_day,
        course_id=request.course_id,
        notes=request.notes,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=204)
async def delete_event(
    event_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    event = db.get(CalendarEvent, event_id)
    if not event or event.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    db.delete(event)
    db.commit()
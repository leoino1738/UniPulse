from fastapi import HTTPException, status
from sqlmodel import Session, select

from models.calendar import CalendarEvent
from schemas.calendar_schemas import CalendarEventCreate


class CalendarService:
    def __init__(self, db: Session):
        self.db = db

    def list_events(self, user_id: int) -> list[CalendarEvent]:
        return self.db.exec(
            select(CalendarEvent).where(CalendarEvent.user_id == user_id)
        ).all()

    def create_event(self, request: CalendarEventCreate, user_id: int) -> CalendarEvent:
        event = CalendarEvent(
            user_id=user_id,
            title=request.title,
            event_type=request.event_type,
            date=request.date,
            end_date=request.end_date,
            all_day=request.all_day,
            course_id=request.course_id,
            notes=request.notes,
        )
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def delete_event(self, event_id: int, user_id: int) -> None:
        event = self.db.get(CalendarEvent, event_id)
        if not event or event.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Event not found"
            )
        self.db.delete(event)
        self.db.commit()

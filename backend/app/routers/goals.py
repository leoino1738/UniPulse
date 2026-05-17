from datetime import date, timedelta
from typing import Annotated, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select
from models.base import get_session
from models.study_goal import StudyGoal
from models.user import User
from services.auth_service import get_current_user

router = APIRouter()


def _current_week_start() -> str:
    today = date.today()
    monday = today - timedelta(days=today.weekday())
    return monday.isoformat()


class GoalCreate(BaseModel):
    text: str
    course_id: Optional[int] = None


class GoalUpdate(BaseModel):
    done: Optional[bool] = None
    text: Optional[str] = None


@router.get("/")
async def list_goals(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    week = _current_week_start()
    goals = db.exec(
        select(StudyGoal).where(
            StudyGoal.user_id == current_user.id,
            StudyGoal.week_start == week,
        )
    ).all()
    return goals


@router.post("/", status_code=201)
async def create_goal(
    body: GoalCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    goal = StudyGoal(
        user_id=current_user.id,
        course_id=body.course_id,
        text=body.text,
        week_start=_current_week_start(),
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.patch("/{goal_id}")
async def update_goal(
    goal_id: int,
    body: GoalUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    goal = db.get(StudyGoal, goal_id)
    if not goal or goal.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Goal not found")
    if body.done is not None:
        goal.done = body.done
    if body.text is not None:
        goal.text = body.text
    db.commit()
    db.refresh(goal)
    return goal


@router.delete("/{goal_id}", status_code=204)
async def delete_goal(
    goal_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    goal = db.get(StudyGoal, goal_id)
    if not goal or goal.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Goal not found")
    db.delete(goal)
    db.commit()

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.goals_schemas import GoalCreate, GoalUpdate
from services.auth_service import get_current_user
from services.goal_service import GoalService

router = APIRouter()


@router.get("/")
async def list_goals(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return GoalService(db).list_goals(current_user.id)


@router.post("/", status_code=201)
async def create_goal(
    body: GoalCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return GoalService(db).create_goal(body, current_user.id)


@router.patch("/{goal_id}")
async def update_goal(
    goal_id: int,
    body: GoalUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return GoalService(db).update_goal(goal_id, body, current_user.id)


@router.delete("/{goal_id}", status_code=204)
async def delete_goal(
    goal_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    GoalService(db).delete_goal(goal_id, current_user.id)

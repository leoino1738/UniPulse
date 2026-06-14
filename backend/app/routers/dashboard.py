from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.user import User
from services.auth_service import get_current_user
from services.dashboard_service import DashboardService

router = APIRouter()


@router.get("/stats")
async def get_dashboard_stats(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    """Returns score trend, weak topics, and summary stats for the dashboard."""
    return DashboardService(db).get_stats(current_user.id)

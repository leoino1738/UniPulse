from datetime import date, timedelta

from fastapi import HTTPException
from sqlmodel import Session, select

from models.study_goal import StudyGoal
from schemas.goals_schemas import GoalCreate, GoalUpdate


def _current_week_start() -> str:
    today = date.today()
    monday = today - timedelta(days=today.weekday())
    return monday.isoformat()


class GoalService:
    def __init__(self, db: Session):
        self.db = db

    def list_goals(self, user_id: int) -> list[StudyGoal]:
        week = _current_week_start()
        return self.db.exec(
            select(StudyGoal).where(
                StudyGoal.user_id == user_id,
                StudyGoal.week_start == week,
            )
        ).all()

    def create_goal(self, request: GoalCreate, user_id: int) -> StudyGoal:
        goal = StudyGoal(
            user_id=user_id,
            course_id=request.course_id,
            text=request.text,
            week_start=_current_week_start(),
        )
        self.db.add(goal)
        self.db.commit()
        self.db.refresh(goal)
        return goal

    def update_goal(self, goal_id: int, request: GoalUpdate, user_id: int) -> StudyGoal:
        goal = self._get_owned(goal_id, user_id)
        if request.done is not None:
            goal.done = request.done
        if request.text is not None:
            goal.text = request.text
        self.db.commit()
        self.db.refresh(goal)
        return goal

    def delete_goal(self, goal_id: int, user_id: int) -> None:
        goal = self._get_owned(goal_id, user_id)
        self.db.delete(goal)
        self.db.commit()

    def _get_owned(self, goal_id: int, user_id: int) -> StudyGoal:
        goal = self.db.get(StudyGoal, goal_id)
        if not goal or goal.user_id != user_id:
            raise HTTPException(status_code=404, detail="Goal not found")
        return goal

from typing import Annotated, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlmodel import Session

from models.base import get_session
from models.exam import ExamSectionQuestionType
from models.user import User
from services.auth_service import get_current_user
from services.exam_service import ExamService

router = APIRouter()


class SectionConfig(BaseModel):
    name: str
    instructions: str = ""
    question_type: ExamSectionQuestionType = ExamSectionQuestionType.MC
    marks: int = 1
    question_count: int = 10
    weight: float = 0.0
    topic_ids: list[int] = []


class ExamConfigCreate(BaseModel):
    course_id: int
    name: str
    total_marks: int = 100
    duration_minutes: int = 120
    difficulty_mix: dict = {"easy": 0.3, "medium": 0.5, "hard": 0.2}
    sections: list[SectionConfig] = []


@router.post("/", status_code=201)
async def create_exam_config(
    body: ExamConfigCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    config = ExamService(db).create_config(
        user_id=current_user.id,
        course_id=body.course_id,
        name=body.name,
        total_marks=body.total_marks,
        duration_minutes=body.duration_minutes,
        difficulty_mix=body.difficulty_mix,
        sections=[s.dict() for s in body.sections],
    )
    return {"id": config.id, "name": config.name, "status": config.status, "course_id": config.course_id}


@router.post("/{config_id}/generate")
async def generate_exam(
    config_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ExamService(db).generate(config_id, current_user.id)


@router.get("/")
async def list_exams(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
    course_id: Optional[int] = None,
):
    return ExamService(db).list_configs(current_user.id, course_id)


@router.get("/{config_id}")
async def get_exam(
    config_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ExamService(db).get_config(config_id, current_user.id)

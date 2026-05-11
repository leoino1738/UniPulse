from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from models.base import get_session
from models.content import CourseMaterial
from models.user import User
from schemas.question_schemas import (
    AttemptRequest,
    AttemptResponse,
    GeneratedQuestionResponse,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
)
from services.auth_service import get_current_user
from services.question_service import QuestionService

router = APIRouter()


@router.post('/questions/generate', response_model=QuestionGenerationResponse)
async def generate_questions(
    request: QuestionGenerationRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    questions, stats = QuestionService(db).generate(request, user_id=current_user.id)
    material = db.get(CourseMaterial, request.source_material_id)
    material_title = material.title if material else 'Unknown'
    return QuestionGenerationResponse(
        questions=[
            GeneratedQuestionResponse.from_orm_with_material(q, material_title)
            for q in questions
        ],
        count=len(questions),
        discarded=stats.get('discarded', 0),
    )


@router.post('/questions/attempt', response_model=AttemptResponse)
async def submit_attempt(
    request: AttemptRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return QuestionService(db).submit_attempt(request, user_id=current_user.id)


@router.get('/questions/{course_id}', response_model=QuestionGenerationResponse)
async def list_questions(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    questions, total = QuestionService(db).list_by_course(course_id)

    # Build a material-id → title map in one pass
    material_ids = {q.source_material_id for q in questions}
    titles: dict[int, str] = {}
    for mid in material_ids:
        mat = db.get(CourseMaterial, mid)
        if mat:
            titles[mid] = mat.title

    return QuestionGenerationResponse(
        questions=[
            GeneratedQuestionResponse.from_orm_with_material(
                q, titles.get(q.source_material_id, 'Unknown')
            )
            for q in questions
        ],
        count=total,
    )

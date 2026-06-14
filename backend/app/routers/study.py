from typing import Annotated
from fastapi import APIRouter, Depends
from sqlmodel import Session
from models.base import get_session
from models.user import User
from schemas.question_schemas import (
    AttemptHistoryResponse,
    AttemptRequest,
    AttemptResponse,
    GeneratedQuestionResponse,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
)
from services.auth_service import get_current_user
from services.question_service import QuestionService

router = APIRouter()


@router.post("/questions/generate", response_model=QuestionGenerationResponse)
async def generate_questions(
    request: QuestionGenerationRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    service = QuestionService(db)
    questions, stats = service.generate(request, user_id=current_user.id)
    material_title = service.material_title(request.source_material_id)
    return QuestionGenerationResponse(
        questions=[
            GeneratedQuestionResponse.from_orm_with_material(q, material_title)
            for q in questions
        ],
        count=len(questions),
        discarded=stats.get("discarded", 0),
    )


@router.post("/questions/attempt", response_model=AttemptResponse)
async def submit_attempt(
    request: AttemptRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return QuestionService(db).submit_attempt(request, user_id=current_user.id)


# IMPORTANT: /questions/attempts/{course_id} must be declared before
# /questions/{course_id} so FastAPI does not match "attempts" as a course id.
@router.get("/questions/attempts/{course_id}", response_model=AttemptHistoryResponse)
async def list_attempts(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return QuestionService(db).list_attempts_by_course(
        course_id=course_id,
        user_id=current_user.id,
    )


@router.get("/questions/{course_id}", response_model=QuestionGenerationResponse)
async def list_questions(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    service = QuestionService(db)
    questions, total = service.list_by_course(course_id)
    # Resolve titles so each question shows its real source title (previously the
    # material id was passed where the title was expected).
    titles = service.material_titles(q.source_material_id for q in questions)

    return QuestionGenerationResponse(
        questions=[
            GeneratedQuestionResponse.from_orm_with_material(
                q, titles.get(q.source_material_id, "Unknown")
            )
            for q in questions
        ],
        count=total,
    )

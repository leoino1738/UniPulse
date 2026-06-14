from typing import Annotated
from fastapi import APIRouter, Depends, status
from sqlmodel import Session

from models.base import get_session
from models.user import User
from schemas.exam_schemas import (
    ExamAnswerSubmission,
    ExamConfigRequest,
    ExamConfigResponse,
    ExamConfigDetailResponse,
    ExamPaperDetailResponse,
    ExamPaperGenerateResponse,
    ExamPaperSummaryResponse,
    ExamSubmissionResponse,
)
from services.auth_service import get_current_user
from services.exam_service import ExamService

router = APIRouter()


# ── CRUD ──────────────────────────────────────────────────────────────────────

@router.post("/config", response_model=ExamConfigResponse, status_code=status.HTTP_201_CREATED)
async def create_exam_config(
    body: ExamConfigRequest,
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
    return ExamConfigResponse(
        id=config.id,
        course_id=config.course_id,
        name=config.name,
        total_marks=config.total_marks,
        duration_minutes=config.duration_minutes,
        status=config.status,
        created_at=config.created_at,
    )


@router.get("/config/{course_id}", response_model=list[ExamConfigResponse])
async def list_exam_configs(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    rows = ExamService(db).list_configs(current_user.id, course_id)
    return [ExamConfigResponse(**r) for r in rows]


@router.get("/config/{config_id}/detail", response_model=ExamConfigDetailResponse)
async def get_exam_config_detail(
    config_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ExamService(db).get_config_detail(config_id, current_user.id)


@router.put("/config/{config_id}", response_model=ExamConfigDetailResponse)
async def update_exam_config(
    config_id: int,
    body: ExamConfigRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ExamService(db).update_config(
        config_id=config_id,
        user_id=current_user.id,
        name=body.name,
        total_marks=body.total_marks,
        duration_minutes=body.duration_minutes,
        difficulty_mix=body.difficulty_mix,
        sections=[s.dict() for s in body.sections] if body.sections is not None else None,
    )


@router.delete("/config/{config_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exam_config(
    config_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    ExamService(db).delete_config(config_id, current_user.id)


# ── Generate paper ────────────────────────────────────────────────────────────

@router.post("/config/{config_id}/generate", response_model=ExamPaperGenerateResponse)
@router.post("/{config_id}/generate", response_model=ExamPaperGenerateResponse)
async def generate_exam(
    config_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ExamService(db).generate(config_id, current_user.id)


@router.get("/{config_id}/papers", response_model=list[ExamPaperSummaryResponse])
async def list_exam_papers(
    config_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ExamService(db).list_papers(config_id, current_user.id)


@router.get("/paper/{paper_id}", response_model=ExamPaperDetailResponse)
async def get_exam_paper(
    paper_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ExamService(db).get_paper(paper_id, current_user.id)


# ── Submission ────────────────────────────────────────────────────────────────

@router.post(
    "/paper/{paper_id}/submit",
    response_model=ExamSubmissionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_exam_paper(
    paper_id: int,
    body: ExamAnswerSubmission,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    submission = ExamService(db).submit(
        paper_id=paper_id,
        user_id=current_user.id,
        answers=body.answers,
    )
    return ExamSubmissionResponse(
        submission_id=submission.id,
        paper_id=submission.paper_id,
        submitted_at=submission.submitted_at,
        status=submission.status,
        score=submission.score,
        marking_result=None,
        marked_at=submission.marked_at,
    )


@router.get("/paper/{paper_id}/submission", response_model=ExamSubmissionResponse)
async def get_exam_submission(
    paper_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return ExamService(db).get_submission(paper_id, current_user.id)


@router.post("/{paper_id}/submit")
async def submit_exam(
    paper_id: int,
    body: dict,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    from services.exam_marking_service import ExamMarkingService
    return ExamMarkingService(db).submit_answers(
        paper_id=paper_id,
        user_id=current_user.id,
        answers=body.get("answers", {}),
    )


@router.post("/submission/{submission_id}/mark")
async def mark_submission(
    submission_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    from services.exam_marking_service import ExamMarkingService
    return ExamMarkingService(db).mark_submission(submission_id, current_user.id)


@router.get("/submission/{submission_id}")
async def get_submission_result(
    submission_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    from services.exam_marking_service import ExamMarkingService
    return ExamMarkingService(db).get_result(submission_id, current_user.id)

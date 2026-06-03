from typing import Annotated
from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlmodel import Session, select
from models.base import get_session
from models.user import User
from models.submission import AssignmentSubmission, AssignmentFeedback, FeedbackCriteriaScore
from services.auth_service import get_current_user
from services.feedback_service import FeedbackService
from schemas.feedback_schemas import FeedbackResponse, FeedbackHistoryResponse

router = APIRouter()

@router.post('/submit', status_code=201)
async def submit_assignment(
    course_id: Annotated[int, Form()],
    title: Annotated[str, Form()],
    file: UploadFile = File(None),
    text_content: Annotated[str | None, Form()] = None,
    rubric: Annotated[str | None, Form()] = None,
    current_user: Annotated[User, Depends(get_current_user)] = None,
    db: Annotated[Session, Depends(get_session)] = None,
):
    return await FeedbackService(db).submit(
        course_id=course_id, title=title, file=file,
        text_content=text_content, user_id=current_user.id, rubric=rubric,
    )

@router.get('/all')
async def list_all_submissions(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    submissions = db.exec(
        select(AssignmentSubmission).where(AssignmentSubmission.user_id == current_user.id)
    ).all()
    results = []
    for sub in submissions:
        feedback = db.exec(select(AssignmentFeedback).where(AssignmentFeedback.submission_id == sub.id)).first()
        criteria = []
        if feedback:
            criteria = [
                {'criterion': c.criterion, 'score': c.score, 'comments': c.comments, 'suggestions': c.suggestions}
                for c in db.exec(select(FeedbackCriteriaScore).where(FeedbackCriteriaScore.feedback_id == feedback.id)).all()
            ]
        results.append({
            'submission_id': sub.id,
            'course_id': sub.course_id,
            'title': sub.title,
            'text_content': sub.text_content,
            'overall_score': feedback.overall_score if feedback else None,
            'overall_grade': feedback.overall_grade if feedback else None,
            'overall_comments': feedback.overall_comments if feedback else None,
            'strengths': feedback.strengths or [] if feedback else [],
            'improvements': feedback.improvements or [] if feedback else [],
            'next_steps': feedback.next_steps or [] if feedback else [],
            'highlights': feedback.highlights or [] if feedback else [],
            'created_at': sub.created_at.isoformat() if sub.created_at else None,
            'criteria': criteria,
        })
    return results

@router.get('/{submission_id}', response_model=FeedbackResponse)
async def get_feedback(
    submission_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return FeedbackService(db).get_feedback(submission_id, user_id=current_user.id)

@router.get('/history/{course_id}', response_model=FeedbackHistoryResponse)
async def feedback_history(
    course_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    return FeedbackService(db).list_by_course(course_id, user_id=current_user.id)

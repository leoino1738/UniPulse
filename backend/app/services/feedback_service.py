import logging
import io
from fastapi import HTTPException
from sqlmodel import Session, select
from models.submission import (
    AssignmentFeedback,
    AssignmentSubmission,
    FeedbackCriteriaScore,
    FeedbackCriterion,
)
from services.ai.feedback_generator import generate_feedback
from services.document_structure import (
    extract_submission_structure_from_text,
    extract_submission_text_and_structure,
)

logger = logging.getLogger(__name__)


def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    ext = filename.lower().split(".")[-1]
    if ext == "pdf":
        try:
            import pdfplumber

            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                return "\n".join(page.extract_text() or "" for page in pdf.pages)
        except Exception as e:
            logger.error(f"PDF extraction failed: {e}")
            raise HTTPException(
                status_code=400, detail="Could not extract text from PDF."
            )
    elif ext == "docx":
        try:
            from docx import Document

            doc = Document(io.BytesIO(file_bytes))
            return "\n".join(p.text for p in doc.paragraphs if p.text.strip())
        except Exception as e:
            logger.error(f"DOCX extraction failed: {e}")
            raise HTTPException(
                status_code=400, detail="Could not extract text from DOCX."
            )
    elif ext == "txt":
        return file_bytes.decode("utf-8", errors="ignore")
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")


class FeedbackService:
    def __init__(self, db: Session):
        self.db = db

    async def submit(self, course_id, title, file, text_content, user_id, rubric=None):
        document_structure = None
        if file and file.filename:
            file_bytes = await file.read()
            text_content, document_structure = extract_submission_text_and_structure(
                file_bytes, file.filename
            )
        elif text_content:
            document_structure = extract_submission_structure_from_text(text_content)

        if not text_content:
            raise HTTPException(
                status_code=400, detail="Provide either a file or text content."
            )

        submission = AssignmentSubmission(
            user_id=user_id,
            course_id=course_id,
            title=title,
            text_content=text_content,
        )
        self.db.add(submission)
        self.db.commit()
        self.db.refresh(submission)

        try:
            ai_result = generate_feedback(
                text_content,
                title,
                rubric=rubric,
                document_structure=document_structure,
            )

            feedback = AssignmentFeedback(
                submission_id=submission.id,
                overall_score=ai_result.overall_score,
                overall_grade=getattr(ai_result, "overall_grade", None),
                overall_comments=ai_result.overall_comments,
                strengths=getattr(ai_result, "strengths", []) or [],
                improvements=getattr(ai_result, "improvements", []) or [],
                next_steps=getattr(ai_result, "next_steps", []) or [],
                highlights=[
                    h.dict() for h in (getattr(ai_result, "highlights", None) or [])
                ],
            )
            self.db.add(feedback)
            self.db.commit()
            self.db.refresh(feedback)

            for c in ai_result.criteria:
                try:
                    criterion_enum = FeedbackCriterion(c.criterion)
                except ValueError:
                    continue
                self.db.add(
                    FeedbackCriteriaScore(
                        feedback_id=feedback.id,
                        criterion=criterion_enum,
                        score=c.score,
                        comments=c.comments,
                        suggestions=c.suggestions,
                    )
                )
            self.db.commit()

            return {
                "submission_id": submission.id,
                "overall_score": feedback.overall_score,
                "overall_grade": feedback.overall_grade,
                "overall_comments": feedback.overall_comments,
                "strengths": feedback.strengths or [],
                "improvements": feedback.improvements or [],
                "next_steps": feedback.next_steps or [],
                "document_structure": document_structure,
                "criteria": [
                    {
                        "criterion": s.criterion,
                        "score": s.score,
                        "comments": s.comments,
                        "suggestions": s.suggestions,
                    }
                    for s in self.db.exec(
                        select(FeedbackCriteriaScore).where(
                            FeedbackCriteriaScore.feedback_id == feedback.id
                        )
                    ).all()
                ],
                "highlights": feedback.highlights or [],
            }
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"AI feedback failed: {e}")
            raise HTTPException(status_code=500, detail=f"AI marking failed: {str(e)}")

    def get_feedback(self, submission_id, user_id):
        submission = self.db.get(AssignmentSubmission, submission_id)
        if not submission or submission.user_id != user_id:
            raise HTTPException(status_code=404, detail="Submission not found")
        feedback = self.db.exec(
            select(AssignmentFeedback).where(
                AssignmentFeedback.submission_id == submission_id
            )
        ).first()
        if not feedback:
            raise HTTPException(status_code=404, detail="Feedback not yet generated")
        criteria = self.db.exec(
            select(FeedbackCriteriaScore).where(
                FeedbackCriteriaScore.feedback_id == feedback.id
            )
        ).all()
        return {
            "submission_id": submission_id,
            "overall_score": feedback.overall_score,
            "overall_grade": feedback.overall_grade,
            "overall_comments": feedback.overall_comments,
            "strengths": feedback.strengths or [],
            "improvements": feedback.improvements or [],
            "next_steps": feedback.next_steps or [],
            "criteria": [
                {
                    "criterion": s.criterion,
                    "score": s.score,
                    "comments": s.comments,
                    "suggestions": s.suggestions,
                }
                for s in criteria
            ],
            "highlights": feedback.highlights or [],
        }

    def list_by_course(self, course_id, user_id):
        from schemas.feedback_schemas import (
            FeedbackHistoryItem,
            FeedbackHistoryResponse,
        )

        submissions = self.db.exec(
            select(AssignmentSubmission).where(
                AssignmentSubmission.course_id == course_id,
                AssignmentSubmission.user_id == user_id,
            )
        ).all()
        items = []
        for s in submissions:
            feedback = self.db.exec(
                select(AssignmentFeedback).where(
                    AssignmentFeedback.submission_id == s.id
                )
            ).first()
            items.append(
                FeedbackHistoryItem(
                    submission_id=s.id,
                    course_id=s.course_id,
                    title=s.title,
                    overall_score=feedback.overall_score if feedback else None,
                    overall_grade=feedback.overall_grade if feedback else None,
                    overall_comments=feedback.overall_comments if feedback else None,
                    created_at=s.created_at,
                )
            )
        return FeedbackHistoryResponse(submissions=items, count=len(items))

    def list_all_for_user(self, user_id) -> list[dict]:
        """Full feedback (incl. criteria/highlights) for all of a user's submissions."""
        submissions = self.db.exec(
            select(AssignmentSubmission).where(AssignmentSubmission.user_id == user_id)
        ).all()
        results: list[dict] = []
        for sub in submissions:
            feedback = self.db.exec(
                select(AssignmentFeedback).where(
                    AssignmentFeedback.submission_id == sub.id
                )
            ).first()
            criteria = []
            if feedback:
                criteria = [
                    {
                        "criterion": c.criterion,
                        "score": c.score,
                        "comments": c.comments,
                        "suggestions": c.suggestions,
                    }
                    for c in self.db.exec(
                        select(FeedbackCriteriaScore).where(
                            FeedbackCriteriaScore.feedback_id == feedback.id
                        )
                    ).all()
                ]
            results.append(
                {
                    "submission_id": sub.id,
                    "course_id": sub.course_id,
                    "title": sub.title,
                    "text_content": sub.text_content,
                    "overall_score": feedback.overall_score if feedback else None,
                    "overall_grade": feedback.overall_grade if feedback else None,
                    "overall_comments": feedback.overall_comments if feedback else None,
                    "strengths": (feedback.strengths or []) if feedback else [],
                    "improvements": (feedback.improvements or []) if feedback else [],
                    "next_steps": (feedback.next_steps or []) if feedback else [],
                    "highlights": (feedback.highlights or []) if feedback else [],
                    "created_at": sub.created_at.isoformat()
                    if sub.created_at
                    else None,
                    "criteria": criteria,
                }
            )
        return results

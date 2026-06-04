import json
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException
from sqlmodel import Session, select

from services.ai.exam_marker import mark_question, ExamMarkingResult

logger = logging.getLogger(__name__)


class ExamMarkingService:
    def __init__(self, db: Session):
        self.db = db

    def mark_submission(self, submission_id: int, user_id: int) -> dict:
        """Mark all answers in a submission and save results."""
        from models.exam import ExamSubmission, SubmissionStatus, GeneratedExamPaper

        submission = self.db.get(ExamSubmission, submission_id)
        if not submission or submission.user_id != user_id:
            raise HTTPException(status_code=404, detail="Submission not found")

        if submission.status == SubmissionStatus.MARKED:
            # Return cached result
            return json.loads(submission.marking_result)

        # Load paper with questions
        paper = self.db.get(GeneratedExamPaper, submission.paper_id)
        if not paper:
            raise HTTPException(status_code=404, detail="Exam paper not found")

        # paper.questions stores the full paper JSON with sections
        paper_data = json.loads(paper.questions)
        model_answers_map = json.loads(paper.model_answers) if paper.model_answers else {}
        answers = json.loads(submission.answers)  # {section_id: {question_id: answer_text}}

        question_results = []
        total_marks_awarded = 0.0
        total_marks_available = 0

        for section in paper_data.get("sections", []):
            section_id = str(section.get("section_id", ""))
            section_answers = answers.get(section_id, {})
            # Also check flat answers format
            if not section_answers and not any(isinstance(v, dict) for v in answers.values()):
                section_answers = answers  # flat format

            for q in section.get("questions", []):
                q_id = str(q.get("id")) if q.get("id") else None
                student_answer = section_answers.get(q_id, "") if q_id else ""
                correct_answer = model_answers_map.get(q_id, q.get("correct_answer", ""))
                marks_available = q.get("marks", section.get("marks", 1))

                result = mark_question(
                    question_type=q.get("question_type", "short_answer"),
                    question_text=q.get("question_text", ""),
                    correct_answer=correct_answer,
                    student_answer=student_answer,
                    marks_available=marks_available,
                    marking_criteria=q.get("explanation", ""),
                    question_id=q.get("id"),
                )

                total_marks_awarded += result.marks_awarded
                total_marks_available += marks_available

                question_results.append({
                    "question_id": q.get("id"),
                    "question_text": q.get("question_text"),
                    "question_type": result.question_type,
                    "marks_available": result.marks_available,
                    "marks_awarded": result.marks_awarded,
                    "score_percentage": result.score_percentage,
                    "student_answer": student_answer,
                    "model_answer_shown": q.get("correct_answer", ""),
                    "feedback": result.feedback,
                    "detail": result.detail,
                })

        score_percentage = (total_marks_awarded / total_marks_available * 100) if total_marks_available > 0 else 0

        marking_result = {
            "submission_id": submission_id,
            "total_marks_awarded": round(total_marks_awarded, 1),
            "total_marks_available": total_marks_available,
            "score_percentage": round(score_percentage, 1),
            "grade": self._get_grade(score_percentage),
            "question_results": question_results,
            "marked_at": datetime.now(timezone.utc).isoformat(),
        }

        # Save results
        submission.marking_result = json.dumps(marking_result)
        submission.score = round(total_marks_awarded)
        submission.status = SubmissionStatus.MARKED
        submission.marked_at = datetime.now(timezone.utc)
        self.db.add(submission)
        self.db.commit()

        return marking_result

    def submit_answers(self, paper_id: int, user_id: int, answers: dict) -> dict:
        """Submit answers for a paper and trigger marking."""
        from models.exam import ExamSubmission, SubmissionStatus, GeneratedExamPaper

        paper = self.db.get(GeneratedExamPaper, paper_id)
        if not paper:
            raise HTTPException(status_code=404, detail="Paper not found")

        submission = ExamSubmission(
            user_id=user_id,
            paper_id=paper_id,
            answers=json.dumps(answers),
            submitted_at=datetime.now(timezone.utc),
            status=SubmissionStatus.SUBMITTED,
        )
        self.db.add(submission)
        self.db.commit()
        self.db.refresh(submission)

        # Mark immediately
        return self.mark_submission(submission.id, user_id)

    def get_result(self, submission_id: int, user_id: int) -> dict:
        from models.exam import ExamSubmission
        submission = self.db.get(ExamSubmission, submission_id)
        if not submission or submission.user_id != user_id:
            raise HTTPException(status_code=404, detail="Not found")
        if not submission.marking_result:
            raise HTTPException(status_code=400, detail="Not yet marked")
        return json.loads(submission.marking_result)

    def _get_grade(self, score_percentage: float) -> str:
        if score_percentage >= 90: return "A+"
        if score_percentage >= 80: return "A"
        if score_percentage >= 70: return "B"
        if score_percentage >= 60: return "C"
        if score_percentage >= 50: return "D"
        return "F"

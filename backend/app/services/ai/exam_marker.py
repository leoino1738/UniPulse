import logging
import re
from pydantic import BaseModel, Field
from typing import Optional
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt

logger = logging.getLogger(__name__)


class MCMarkingResult(BaseModel):
    marks_awarded: int
    score_percentage: float
    feedback: str


class ShortAnswerMarkingResult(BaseModel):
    marks_awarded: float
    score_percentage: float
    feedback: str
    key_points_covered: list[str] = []
    key_points_missed: list[str] = []


class CriterionScore(BaseModel):
    criterion: str
    marks_available: int
    marks_awarded: float
    feedback: str


class EssayMarkingResult(BaseModel):
    marks_awarded: float
    score_percentage: float
    overall_feedback: str
    criterion_scores: list[CriterionScore] = []
    strengths: list[str] = []
    improvements: list[str] = []


class ExamMarkingResult(BaseModel):
    question_id: Optional[int] = None
    question_type: str
    marks_available: int
    marks_awarded: float
    score_percentage: float
    feedback: str
    detail: Optional[dict] = None


def mark_mc(
    question_text: str,
    correct_answer: str,
    student_answer: str,
    marks_available: int,
) -> ExamMarkingResult:
    """Mark a multiple choice question — full marks or zero."""
    # Try simple letter extraction first (avoid AI call for simple case)
    student_letter = re.search(r'\b([A-Da-d])\b', student_answer.strip())
    if student_letter:
        student_letter = student_letter.group(1).upper()
        correct_letter = correct_answer.strip()[0].upper()
        is_correct = student_letter == correct_letter
        return ExamMarkingResult(
            question_type="multiple_choice",
            marks_available=marks_available,
            marks_awarded=marks_available if is_correct else 0,
            score_percentage=100.0 if is_correct else 0.0,
            feedback=f"Correct — {correct_letter} is right." if is_correct
                     else f"Incorrect — you answered {student_letter}, correct answer is {correct_letter}.",
        )

    # Fallback to AI for ambiguous answers
    class MCResult(BaseModel):
        marks_awarded: int
        score_percentage: float
        feedback: str

    try:
        result = call_ai(
            system_prompt=load_prompt("exam_mark_mc_system.txt"),
            user_prompt=f"Question: {question_text}\nCorrect answer: {correct_answer}\nMarks available: {marks_available}\nStudent answer: {student_answer}",
            response_schema=MCResult,
            model=MODELS["fast"],
            max_tokens_key="feedback",
        )
        return ExamMarkingResult(
            question_type="multiple_choice",
            marks_available=marks_available,
            marks_awarded=min(result.marks_awarded, marks_available),
            score_percentage=result.score_percentage,
            feedback=result.feedback,
        )
    except Exception as e:
        logger.error(f"MC marking failed: {e}")
        return ExamMarkingResult(
            question_type="multiple_choice",
            marks_available=marks_available,
            marks_awarded=0,
            score_percentage=0.0,
            feedback="Could not mark this response automatically.",
        )


def mark_short_answer(
    question_text: str,
    correct_answer: str,
    student_answer: str,
    marks_available: int,
    marking_criteria: str = "",
) -> ExamMarkingResult:
    """Mark a short answer with partial credit."""
    if not student_answer or not student_answer.strip():
        return ExamMarkingResult(
            question_type="short_answer",
            marks_available=marks_available,
            marks_awarded=0,
            score_percentage=0.0,
            feedback="No answer provided.",
        )

    class SAResult(BaseModel):
        marks_awarded: float
        score_percentage: float
        feedback: str
        key_points_covered: list[str] = []
        key_points_missed: list[str] = []

    user_prompt = f"""Question: {question_text}

Model answer: {correct_answer}

Marking criteria: {marking_criteria or 'Use the model answer as the guide'}

Marks available: {marks_available}

Student answer: {student_answer}"""

    try:
        result = call_ai(
            system_prompt=load_prompt("exam_mark_short_answer_system.txt"),
            user_prompt=user_prompt,
            response_schema=SAResult,
            model=MODELS["fast"],
            max_tokens_key="feedback",
        )
        return ExamMarkingResult(
            question_type="short_answer",
            marks_available=marks_available,
            marks_awarded=min(round(result.marks_awarded, 1), marks_available),
            score_percentage=min(result.score_percentage, 100.0),
            feedback=result.feedback,
            detail={
                "key_points_covered": result.key_points_covered,
                "key_points_missed": result.key_points_missed,
            },
        )
    except Exception as e:
        logger.error(f"Short answer marking failed: {e}")
        return ExamMarkingResult(
            question_type="short_answer",
            marks_available=marks_available,
            marks_awarded=0,
            score_percentage=0.0,
            feedback="Could not mark this response automatically.",
        )


def mark_essay(
    question_text: str,
    model_answer: str,
    student_answer: str,
    marks_available: int,
    marking_criteria: str = "",
) -> ExamMarkingResult:
    """Mark an essay with rubric-based criteria scoring using gpt-4o."""
    if not student_answer or not student_answer.strip():
        return ExamMarkingResult(
            question_type="essay",
            marks_available=marks_available,
            marks_awarded=0,
            score_percentage=0.0,
            feedback="No answer provided.",
        )

    class CriterionScoreModel(BaseModel):
        criterion: str
        marks_available: int
        marks_awarded: float
        feedback: str

    class EssayResult(BaseModel):
        marks_awarded: float
        score_percentage: float
        overall_feedback: str
        criterion_scores: list[CriterionScoreModel] = []
        strengths: list[str] = []
        improvements: list[str] = []

    user_prompt = f"""Essay question: {question_text}

Model answer (examiner's exemplar):
{model_answer}

Marking criteria:
{marking_criteria or f'Assess critical analysis, use of evidence, structure, and clarity. Total marks: {marks_available}'}

Total marks available: {marks_available}

Student essay:
{student_answer[:4000]}"""

    try:
        result = call_ai(
            system_prompt=load_prompt("exam_mark_essay_system.txt"),
            user_prompt=user_prompt,
            response_schema=EssayResult,
            model=MODELS["standard"],  # gpt-4o for essays
            max_tokens_key="feedback",
        )
        return ExamMarkingResult(
            question_type="essay",
            marks_available=marks_available,
            marks_awarded=min(round(result.marks_awarded, 1), marks_available),
            score_percentage=min(result.score_percentage, 100.0),
            feedback=result.overall_feedback,
            detail={
                "criterion_scores": [c.dict() for c in result.criterion_scores],
                "strengths": result.strengths,
                "improvements": result.improvements,
            },
        )
    except Exception as e:
        logger.error(f"Essay marking failed: {e}")
        return ExamMarkingResult(
            question_type="essay",
            marks_available=marks_available,
            marks_awarded=0,
            score_percentage=0.0,
            feedback="Could not mark this response automatically.",
        )


def mark_question(
    question_type: str,
    question_text: str,
    correct_answer: str,
    student_answer: str,
    marks_available: int,
    marking_criteria: str = "",
    question_id: Optional[int] = None,
) -> ExamMarkingResult:
    """Route to the correct marker based on question type."""
    q_type = question_type.lower().replace("_", "").replace("-", "")

    if q_type in ("multiplechoice", "mc"):
        result = mark_mc(question_text, correct_answer, student_answer, marks_available)
    elif q_type in ("shortanswer", "sa", "short"):
        result = mark_short_answer(question_text, correct_answer, student_answer, marks_available, marking_criteria)
    elif q_type == "essay":
        result = mark_essay(question_text, correct_answer, student_answer, marks_available, marking_criteria)
    else:
        result = mark_short_answer(question_text, correct_answer, student_answer, marks_available, marking_criteria)

    result.question_id = question_id
    return result

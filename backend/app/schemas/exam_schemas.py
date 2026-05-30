from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from models.exam import ExamSectionQuestionType, SubmissionStatus
from models.question import Difficulty, QuestionType


class ExamSectionRequest(BaseModel):
    name: str
    instructions: str = ""
    question_type: ExamSectionQuestionType = ExamSectionQuestionType.MC
    marks: int = Field(default=1, ge=1)
    question_count: int = Field(default=10, ge=1)
    weight: float = Field(default=0.0, ge=0.0, le=100.0)
    topic_ids: list[int] = []


class ExamConfigRequest(BaseModel):
    course_id: int
    name: str
    total_marks: int = Field(default=100, ge=1)
    duration_minutes: int = Field(default=120, ge=1)
    difficulty_mix: dict = {"easy": 0.3, "medium": 0.5, "hard": 0.2}
    sections: list[ExamSectionRequest] = []


class ExamSectionResponse(BaseModel):
    id: int
    exam_config_id: int
    name: str
    instructions: str
    question_type: ExamSectionQuestionType
    marks: int
    question_count: int
    weight: float
    order: int


class ExamConfigResponse(BaseModel):
    id: int
    course_id: int
    name: str
    total_marks: int
    duration_minutes: int
    status: str
    created_at: datetime


class ExamConfigDetailResponse(ExamConfigResponse):
    difficulty_mix: dict
    sections: list[ExamSectionResponse]
    paper: Optional[dict] = None


class ExamPaperQuestionResponse(BaseModel):
    id: Optional[int] = None
    question_text: str
    question_type: QuestionType
    difficulty: Difficulty
    options: Optional[list] = None
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None
    marks: int


class ExamPaperSectionResponse(BaseModel):
    section_id: int
    name: str
    instructions: str
    question_type: ExamSectionQuestionType
    marks: int
    questions: list[ExamPaperQuestionResponse]


class ExamPaperCoverageResponse(BaseModel):
    total_questions: int
    topics_available: int
    sections: int


class ExamPaperDetailResponse(BaseModel):
    paper_id: int
    exam_config_id: int
    paper_number: int
    created_at: datetime
    exam_id: int
    name: str
    total_marks: int
    duration_minutes: int
    sections: list[ExamPaperSectionResponse]
    coverage: ExamPaperCoverageResponse


class ExamPaperSummaryResponse(BaseModel):
    paper_id: int
    exam_config_id: int
    paper_number: int
    created_at: datetime
    name: str
    total_marks: int
    duration_minutes: int
    total_questions: int


class ExamPaperGenerateResponse(ExamPaperDetailResponse):
    pass


class ExamAnswerSubmission(BaseModel):
    answers: dict[str, dict[str, str]]


class ExamSubmissionResponse(BaseModel):
    submission_id: int
    paper_id: int
    submitted_at: datetime
    status: SubmissionStatus
    score: Optional[int] = None
    marking_result: Optional[dict] = None
    marked_at: Optional[datetime] = None


# ── Marking result schemas ────────────────────────────────────────────────────

class QuestionMarkingDetail(BaseModel):
    key_points_covered: list[str] = []
    key_points_missed: list[str] = []
    criterion_scores: list[dict] = []
    strengths: list[str] = []
    improvements: list[str] = []


class QuestionMarkingResult(BaseModel):
    question_id: Optional[int] = None
    question_text: str
    question_type: str
    marks_available: int
    marks_awarded: float
    score_percentage: float
    student_answer: str
    model_answer_shown: str
    feedback: str
    detail: Optional[QuestionMarkingDetail] = None


class ExamMarkingResultResponse(BaseModel):
    submission_id: int
    total_marks_awarded: float
    total_marks_available: int
    score_percentage: float
    grade: str
    question_results: list[QuestionMarkingResult]
    marked_at: str

from pydantic import BaseModel, Field

from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt


class ScoredAnswer(BaseModel):
    score: float = Field(ge=0.0, le=1.0)
    feedback: str


def score_answer(question_text: str, correct_answer: str, student_answer: str) -> ScoredAnswer:
    user_prompt = (
        f"Question: {question_text}\n\n"
        f"Model answer: {correct_answer}\n\n"
        f"Student answer: {student_answer}"
    )
    return call_ai(
        system_prompt=load_prompt("answer_feedback_system.txt"),
        user_prompt=user_prompt,
        response_schema=ScoredAnswer,
        model=MODELS["fast"],
        max_tokens_key="feedback",
    )

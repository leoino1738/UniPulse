import logging
from typing import List
from pydantic import BaseModel
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt

logger = logging.getLogger(__name__)


class CriteriaScore(BaseModel):
    criterion: str
    score: float
    comments: str
    suggestions: str


class FeedbackResponse(BaseModel):
    overall_score: float
    overall_comments: str
    criteria: List[CriteriaScore]


def generate_feedback(text_content: str, title: str) -> FeedbackResponse:
    user_prompt = f"""Assignment title: {title}

Assignment text:
{text_content}"""

    result = call_ai(
        system_prompt=load_prompt("feedback_system.txt"),
        user_prompt=user_prompt,
        response_schema=FeedbackResponse,
        model=MODELS["fast"],
        max_tokens_key="feedback",
    )

    logger.info(f"Generated feedback for '{title}' — overall score: {result.overall_score}")
    return result

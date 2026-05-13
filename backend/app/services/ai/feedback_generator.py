import logging
from typing import List, Optional
from pydantic import BaseModel
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt

logger = logging.getLogger(__name__)

class CriterionFeedback(BaseModel):
    criterion: str
    score: float
    comments: str
    suggestions: Optional[str] = None

class FeedbackResponse(BaseModel):
    overall_score: float
    overall_comments: str
    criteria: List[CriterionFeedback]

def generate_feedback(text_content: str, title: str) -> FeedbackResponse:
    user_prompt = f"""Mark the assignment below using this rubric:
- argument
- structure
- evidence
- clarity

Submission title: {title}

Submission content:
{text_content[:8000]}

Requirements:
- Score each criterion from 1 to 10.
- Provide one overall score from 1 to 10.
- Be specific and actionable.
- Return exactly one JSON object matching the required schema.
- Include exactly these criteria: argument, structure, evidence, clarity."""

    result = call_ai(
        system_prompt=load_prompt("feedback_system.txt"),
        user_prompt=user_prompt,
        response_schema=FeedbackResponse,
        model=MODELS["fast"],
        max_tokens_key="feedback",
    )
    logger.info(f"Generated feedback for '{title}' — overall score: {result.overall_score}")
    return result

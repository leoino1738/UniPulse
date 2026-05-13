<<<<<<< HEAD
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
=======
from typing import List, Literal, Optional

from pydantic import BaseModel

from models.submission import FeedbackCriterion
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt


class FeedbackCriterionResult(BaseModel):
    criterion: Literal["argument", "structure", "evidence", "clarity"]
    score: float
    comments: str
    suggestions: Optional[str] = None
>>>>>>> ea5bc038547f607cf08510cacb246bfdb85576c7


class FeedbackResponse(BaseModel):
    overall_score: float
    overall_comments: str
<<<<<<< HEAD
    criteria: List[CriteriaScore]


def generate_feedback(text_content: str, title: str) -> FeedbackResponse:
    user_prompt = f"""Assignment title: {title}

Assignment text:
{text_content}"""

    result = call_ai(
=======
    criteria: List[FeedbackCriterionResult]


def generate_feedback(text_content: str, title: str) -> FeedbackResponse:
    """
    Generate structured marking feedback for an assignment submission.

    The response shape matches what `FeedbackService` expects:
    - overall_score
    - overall_comments
    - criteria entries for the rubric
    """

    criterion_list = ", ".join(c.value for c in FeedbackCriterion)

    user_prompt = f"""Mark the assignment below using this rubric:
- argument
- structure
- evidence
- clarity

Submission title: {title}

Submission content:
{text_content}

Requirements:
- Score each criterion from 1 to 10.
- Provide one overall score from 1 to 10.
- Be specific and actionable.
- Return exactly one JSON object matching the required schema.
- Include exactly these criteria: {criterion_list}."""

    return call_ai(
>>>>>>> ea5bc038547f607cf08510cacb246bfdb85576c7
        system_prompt=load_prompt("feedback_system.txt"),
        user_prompt=user_prompt,
        response_schema=FeedbackResponse,
        model=MODELS["fast"],
        max_tokens_key="feedback",
    )
<<<<<<< HEAD

    logger.info(f"Generated feedback for '{title}' — overall score: {result.overall_score}")
    return result
=======
>>>>>>> ea5bc038547f607cf08510cacb246bfdb85576c7

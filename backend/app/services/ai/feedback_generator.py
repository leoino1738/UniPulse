import logging
from typing import Any, List, Optional
from pydantic import BaseModel
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt
from services.document_structure import format_document_structure_for_prompt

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
    strengths: List[str]
    improvements: List[str]
    next_steps: List[str]

def generate_feedback(
    text_content: str,
    title: str,
    rubric: Optional[str] = None,
    document_structure: Optional[dict[str, Any]] = None,
) -> FeedbackResponse:
    if rubric and rubric.strip():
        rubric_section = f"""Use the following rubric provided by the student:
{rubric}

Map your feedback criteria to the rubric items above."""
    else:
        rubric_section = """Use these standard criteria:
- argument: quality of thesis and argumentation
- structure: organisation and flow
- evidence: use of sources and examples
- clarity: writing quality and communication"""

    structure_section = format_document_structure_for_prompt(document_structure)

    user_prompt = f"""Mark the assignment below.

{rubric_section}

Document structure:
{structure_section}

Submission title: {title}

Submission content:
{text_content[:8000]}

Requirements:
- Score each criterion from 1.0 to 10.0, using one decimal place (e.g. 6.5, 7.8, 8.3).
- Provide one overall score from 1.0 to 10.0, using one decimal place.
- Be precise and differentiated — avoid rounding to whole numbers.
- Be specific and actionable in your feedback.
- Use the document structure to assess organisation, paragraph flow, and conclusion strength.
- Return exactly one JSON object matching the required schema.
- Include exactly these criterion keys: argument, structure, evidence, clarity.
- strengths: 3 specific things the student did well (each 1-2 sentences).
- improvements: 3 specific areas that need work (each 1-2 sentences).
- next_steps: 3 concrete actionable steps the student should take (each 1-2 sentences)."""

    result = call_ai(
        system_prompt=load_prompt("feedback_system.txt"),
        user_prompt=user_prompt,
        response_schema=FeedbackResponse,
        model=MODELS["fast"],
        max_tokens_key="feedback",
    )
    logger.info(f"Generated feedback for '{title}' — overall score: {result.overall_score}")
    return result

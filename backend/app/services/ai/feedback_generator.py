import logging
from typing import Any, List, Optional
from pydantic import BaseModel, field_validator
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt
from services.document_structure import format_document_structure_for_prompt

logger = logging.getLogger(__name__)


def score_to_grade(score: float) -> str:
    """Map a 1-10 overall score to a letter grade (M4-R2)."""
    if score >= 8.5:
        return "A"
    if score >= 7:
        return "B"
    if score >= 5.5:
        return "C"
    if score >= 4:
        return "D"
    return "F"


class CriterionFeedback(BaseModel):
    criterion: str
    score: float
    comments: str
    suggestions: Optional[str] = None


class InlineHighlight(BaseModel):
    passage_text: str
    feedback: str
    suggested_rewrite: Optional[str] = None


class FeedbackResponse(BaseModel):
    overall_score: float
    overall_grade: str = ""
    overall_comments: str
    criteria: List[CriterionFeedback]
    strengths: List[str]
    improvements: List[str]
    next_steps: List[str]
    highlights: Optional[List[InlineHighlight]] = None

    @field_validator("overall_score")
    @classmethod
    def validate_overall_score(cls, v: float) -> float:
        if not (1 <= v <= 10):
            raise ValueError(f"overall_score {v} out of range 1-10")
        return v

    @field_validator("highlights")
    @classmethod
    def validate_highlights(cls, v):
        if v is None:
            return v
        for h in v:
            if not h.passage_text or not h.passage_text.strip():
                raise ValueError("highlight passage_text cannot be empty")
            if not h.feedback or not h.feedback.strip():
                raise ValueError("highlight feedback cannot be empty")
        return v

    @field_validator("criteria")
    @classmethod
    def validate_criteria(cls, v: List[CriterionFeedback]) -> List[CriterionFeedback]:
        required = {"argument", "structure", "evidence", "clarity"}
        present = {c.criterion for c in v}
        missing = required - present
        if missing:
            raise ValueError(f"Missing required criteria: {missing}")
        for c in v:
            if not (1 <= c.score <= 10):
                raise ValueError(
                    f"Criterion {c.criterion} score {c.score} out of range 1-10"
                )
        return v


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
- Score each criterion from 1 to 10 (e.g. 6.5, 7.8, 8.3).
- Provide one overall score from 1 to 10.
- Be precise and differentiated — use one decimal place, avoid rounding to whole numbers.
- Be specific and actionable in your feedback.
- Use the document structure to assess organisation, paragraph flow, and conclusion strength.
- Return exactly one JSON object matching the required schema.
- Include exactly these criterion keys: argument, structure, evidence, clarity.
- strengths: 3 specific things the student did well (each 1-2 sentences).
- improvements: 3 specific areas that need work (each 1-2 sentences).
- next_steps: 3 concrete actionable steps the student should take (each 1-2 sentences).
- highlights: 2-4 inline annotations. For each, quote a short passage (passage_text), explain what works or needs improvement (feedback), and optionally provide a suggested_rewrite."""

    result = call_ai(
        system_prompt=load_prompt("feedback_system.txt"),
        user_prompt=user_prompt,
        response_schema=FeedbackResponse,
        model=MODELS["standard"],
        max_tokens_key="feedback",
    )
    result.overall_grade = score_to_grade(result.overall_score)
    logger.info(
        f"Generated feedback for '{title}' — overall {result.overall_score}/10 "
        f"(grade {result.overall_grade})"
    )
    return result

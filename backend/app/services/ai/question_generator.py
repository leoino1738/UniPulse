import logging
from typing import Literal, List, Optional
from pydantic import BaseModel
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt
from services.ai.cache import get_cached_questions, make_cache_key, set_cached_questions

logger = logging.getLogger(__name__)

class AIQuestion(BaseModel):
    question_text: str
    question_type: Literal["multiple_choice", "short_answer", "essay"]
    difficulty: Literal["easy", "medium", "hard"]
    options: List[str] = []
    correct_answer: str
    explanation: str


class QuestionsResponse(BaseModel):
    questions: List[AIQuestion]


def generate_questions(
    content: str,
    count: int = 5,
    difficulty: Literal["easy", "medium", "hard"] = "medium",
    question_types: Optional[List[str]] = None,
    material_id: Optional[int] = None,
) -> List[AIQuestion]:

    """
    Generate practice questions from extracted course content.

    Args:
        content:        Extracted text from a PDF, PPTX, or transcript
        count:          Number of questions to generate
        difficulty:     easy | medium | hard
        question_types: ["multiple_choice", "short_answer"] or None for mixed

    Returns:
        List of validated GeneratedQuestion objects
    """
    if question_types is None:
        question_types = ["multiple_choice", "short_answer"]

    if material_id is not None:
        cache_key = make_cache_key(material_id, count, difficulty, question_types)
        cached = get_cached_questions(cache_key)
        if cached is not None:
            return [AIQuestion(**q) for q in cached]

    types_str = " and ".join(question_types)

    user_prompt = f"""Generate exactly {count} practice questions from the content below.

Requirements:
- Difficulty: {difficulty}
- Question types: {types_str}
- Mix the types evenly if multiple types requested
- Base every question strictly on the content provided

Content:
{content}"""

    result = call_ai(
        system_prompt=load_prompt("question_gen_system.txt"),
        user_prompt=user_prompt,
        response_schema=QuestionsResponse,
        model=MODELS["fast"],
        max_tokens_key="questions",
    )

    logger.info(f"Generated {len(result.questions)} questions at {difficulty} difficulty")

    if material_id is not None:
        set_cached_questions(cache_key, [q.model_dump() for q in result.questions])

    return result.questions
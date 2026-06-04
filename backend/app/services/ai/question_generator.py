import logging
from typing import Literal, List, Optional
from pydantic import BaseModel
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt
from services.ai.cache import (
    cache_get,
    cache_set,
    get_cached_questions,
    make_cache_key,
    make_content_key,
    set_cached_questions,
)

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
    chunk_id: Optional[int] = None,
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
        cache_key = make_cache_key(
            material_id, count, difficulty, question_types, chunk_id=chunk_id
        )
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

    logger.info(
        f"Generated {len(result.questions)} questions at {difficulty} difficulty"
    )

    if material_id is not None:
        set_cached_questions(cache_key, [q.model_dump() for q in result.questions])

    return result.questions


def generate_exam_questions(
    content: str,
    question_type: str,
    count: int,
    difficulty: str = "medium",
    section_name: str = "",
    marks_per_question: int = 1,
    difficulty_mix: dict | None = None,
) -> List[AIQuestion]:
    """Generate questions in exam context with type-specific prompts and models."""

    # Select prompt and model based on question type
    if question_type in ("multiple_choice", "MC"):
        system_prompt = load_prompt("exam_mc_system.txt")
        model = MODELS["fast"]  # gpt-4o-mini for MC
        q_type_str = "multiple_choice"
    elif question_type in ("essay", "ESSAY"):
        system_prompt = load_prompt("exam_essay_system.txt")
        model = MODELS["standard"]  # gpt-4o for essays
        q_type_str = "essay"
    else:
        system_prompt = load_prompt("exam_short_answer_system.txt")
        model = MODELS["fast"]  # gpt-4o-mini for short answer
        q_type_str = "short_answer"

    mix_str = ""
    if difficulty_mix:
        mix_str = f"\nDifficulty distribution: {int(difficulty_mix.get('easy',0.3)*100)}% easy, {int(difficulty_mix.get('medium',0.5)*100)}% medium, {int(difficulty_mix.get('hard',0.2)*100)}% hard"

    user_prompt = f"""Generate exactly {count} {q_type_str} questions for the following exam section.

Exam section: {section_name}
Marks per question: {marks_per_question}
Questions needed: {count}{mix_str}

Source content:
{content[:6000]}

Generate questions that are appropriate for a formal university exam worth {marks_per_question} marks each.
Include complete model answers suitable for marking."""

    class QuestionsResponse(BaseModel):
        questions: List[AIQuestion]

    cache_key = make_content_key(
        "exam_q",
        content,
        type=q_type_str,
        count=count,
        difficulty=difficulty,
        section=section_name,
        marks=marks_per_question,
    )
    cached = cache_get(cache_key)
    if cached is not None:
        return [AIQuestion(**q) for q in cached]

    try:
        result = call_ai(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            response_schema=QuestionsResponse,
            model=model,
            max_tokens_key="questions",
        )
        questions = result.questions[:count]
        cache_set(cache_key, [q.model_dump() for q in questions])
        return questions
    except Exception as e:
        logger.error(f"Exam question generation failed for {q_type_str}: {e}")
        return []

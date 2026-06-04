import logging
from typing import List, Optional
from pydantic import BaseModel
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai, load_prompt
from services.ai.cache import cache_get, cache_set, make_content_key

logger = logging.getLogger(__name__)


class NoteSection(BaseModel):
    heading: str
    summary: str
    key_terms: List[str]


class StudyNotesResponse(BaseModel):
    sections: List[NoteSection]
    key_concepts: List[str]


def generate_notes(
    content: str,
    material_id: Optional[int] = None,
) -> StudyNotesResponse:
    """
    Restructure extracted course content into structured study notes.

    Args:
        content:     Extracted text from a PDF, PPTX, or transcript
        material_id: Optional material ID (unused currently, reserved for caching)

    Returns:
        StudyNotesResponse with sections (heading, summary, key_terms) and key_concepts
    """
    cache_key = make_content_key("notes", content)
    cached = cache_get(cache_key)
    if cached is not None:
        return StudyNotesResponse(**cached)

    user_prompt = f"""Generate structured study notes from the university course content below.

Content:
{content}"""

    result = call_ai(
        system_prompt=load_prompt("notes_system.txt"),
        user_prompt=user_prompt,
        response_schema=StudyNotesResponse,
        model=MODELS["fast"],
        max_tokens_key="notes",
    )

    cache_set(cache_key, result.model_dump())
    logger.info(
        "Generated %d note sections with %d key concepts",
        len(result.sections),
        len(result.key_concepts),
    )
    return result

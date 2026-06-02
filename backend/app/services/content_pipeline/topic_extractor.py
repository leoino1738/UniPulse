import logging
from typing import List
from pydantic import BaseModel
from sqlmodel import Session
from models.content import Topic, Transcript, TranscriptSegment
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai

logger = logging.getLogger(__name__)

# Max characters of transcript text sent to the model per call. Long lectures
# are windowed into pieces of this size so the FULL transcript is covered
# rather than truncated.
WINDOW_CHARS = 6000


class TopicResult(BaseModel):
    title: str
    start_time: float
    end_time: float
    summary: str


class TopicsResponse(BaseModel):
    topics: List[TopicResult]


def _window_segments(segments, window_chars: int = WINDOW_CHARS) -> List[str]:
    """Group segment lines into windows that each fit within ``window_chars``.

    Segments are never split mid-line; a single oversized line forms its own
    window so nothing is dropped.
    """
    windows: List[str] = []
    current: List[str] = []
    current_len = 0

    for seg in segments:
        line = f"[{seg.start_time:.1f}s] {seg.text}"
        line_len = len(line) + 1  # account for the joining newline

        if current and current_len + line_len > window_chars:
            windows.append("\n".join(current))
            current = []
            current_len = 0

        current.append(line)
        current_len += line_len

    if current:
        windows.append("\n".join(current))

    return windows


def _merge_topics(topics: List[TopicResult]) -> List[TopicResult]:
    """Merge topics from multiple windows: sort chronologically and drop
    obvious duplicate / adjacent-overlapping titles."""
    ordered = sorted(topics, key=lambda t: t.start_time)

    merged: List[TopicResult] = []
    seen_titles: set[str] = set()
    for t in ordered:
        key = t.title.strip().lower()
        if merged and key == merged[-1].title.strip().lower():
            # Adjacent duplicate title: extend the previous topic's range.
            merged[-1].end_time = max(merged[-1].end_time, t.end_time)
            continue
        if key in seen_titles:
            continue
        seen_titles.add(key)
        merged.append(t)

    return merged


def extract_topics(
    material_id: int, transcript: Transcript, db: Session
) -> List[Topic]:
    """Use AI to extract topics from transcript segments and save to DB."""
    segments = (
        db.query(TranscriptSegment)
        .filter(TranscriptSegment.transcript_id == transcript.id)
        .order_by(TranscriptSegment.index)
        .all()
    )

    if not segments:
        logger.warning(f"No segments found for transcript {transcript.id}")
        return []

    system_prompt = """You are an educational content analyser. Extract clear, distinct topics from lecture transcripts. Return structured JSON only."""

    windows = _window_segments(segments)
    logger.info(
        f"Extracting topics over {len(windows)} window(s) for material {material_id}"
    )

    try:
        all_topics: List[TopicResult] = []
        for window_idx, window_text in enumerate(windows):
            user_prompt = f"""Analyse this lecture transcript and identify the main topics covered.

Transcript:
{window_text}

For each topic:
- Give it a clear title
- Note the start and end time in seconds
- Write a 1-2 sentence summary

Return 3-8 topics that cover this section of the lecture."""

            result = call_ai(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                response_schema=TopicsResponse,
                model=MODELS["fast"],
                max_tokens_key="feedback",
            )
            all_topics.extend(result.topics)
            logger.info(
                f"Window {window_idx + 1}/{len(windows)} produced "
                f"{len(result.topics)} topic(s)"
            )

        merged = _merge_topics(all_topics)

        topics = []
        for t in merged:
            topic = Topic(
                material_id=material_id,
                title=t.title,
                start_time=t.start_time,
                end_time=t.end_time,
                summary=t.summary,
            )
            db.add(topic)
            topics.append(topic)
        db.commit()
        logger.info(f"Extracted {len(topics)} topics for material {material_id}")
        return topics
    except Exception as e:
        logger.error(f"Topic extraction failed for material {material_id}: {e}")
        return []

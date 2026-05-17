import logging
from typing import List
from pydantic import BaseModel
from sqlmodel import Session
from models.content import Topic, Transcript, TranscriptSegment
from services.ai.ai_config import MODELS
from services.ai.base_ai_service import call_ai

logger = logging.getLogger(__name__)


class TopicResult(BaseModel):
    title: str
    start_time: float
    end_time: float
    summary: str


class TopicsResponse(BaseModel):
    topics: List[TopicResult]


def extract_topics(material_id: int, transcript: Transcript, db: Session) -> List[Topic]:
    """Use AI to extract topics from transcript segments and save to DB."""
    segments = db.query(TranscriptSegment).filter(
        TranscriptSegment.transcript_id == transcript.id
    ).order_by(TranscriptSegment.index).all()

    if not segments:
        logger.warning(f"No segments found for transcript {transcript.id}")
        return []

    # Build a condensed transcript with timestamps
    transcript_text = "\n".join(
        f"[{seg.start_time:.1f}s] {seg.text}"
        for seg in segments[:100]  # cap at 100 segments
    )

    user_prompt = f"""Analyse this lecture transcript and identify the main topics covered.

Transcript:
{transcript_text[:6000]}

For each topic:
- Give it a clear title
- Note the start and end time in seconds
- Write a 1-2 sentence summary

Return 3-8 topics that cover the full lecture."""

    system_prompt = """You are an educational content analyser. Extract clear, distinct topics from lecture transcripts. Return structured JSON only."""

    try:
        result = call_ai(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            response_schema=TopicsResponse,
            model=MODELS["fast"],
            max_tokens_key="feedback",
        )

        topics = []
        for t in result.topics:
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

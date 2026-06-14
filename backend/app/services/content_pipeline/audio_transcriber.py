import logging
import tempfile
import os

from openai import OpenAI
from sqlmodel import Session, select

from models.content import Transcript, TranscriptSegment
from services.content_pipeline.audio_chunker import (
    WHISPER_MAX_BYTES,
    split_audio,
)

logger = logging.getLogger(__name__)


def _get(seg, key):
    return seg[key] if isinstance(seg, dict) else getattr(seg, key)


def transcribe(file_url: str, material_id: int, db: Session) -> Transcript:
    """Download audio from Spaces, transcribe via Whisper, save segments to DB.

    Large files (> Whisper's 25MB limit) are split into time-ordered chunks,
    transcribed individually, then stitched back together with cumulative
    timestamps so the saved segments are globally monotonic.
    """

    # Return existing transcript if already processed
    existing = db.exec(
        select(Transcript).where(Transcript.material_id == material_id)
    ).first()
    if existing:
        logger.info(
            f"Transcript already exists for material {material_id}, skipping Whisper call"
        )
        return existing

    from services.storage_service import StorageService
    from config import settings

    prefix = f"{settings.SPACES_ENDPOINT}/{settings.SPACES_BUCKET}/"
    key = file_url.removeprefix(prefix)

    logger.info(f"Downloading audio file: {key}")
    file_bytes = StorageService().download_file(key)

    suffix = os.path.splitext(key)[-1] or ".mp3"
    chunks = split_audio(file_bytes, suffix, max_bytes=WHISPER_MAX_BYTES)
    logger.info(
        f"Sending {len(chunks)} chunk(s) to Whisper API (material_id={material_id})"
    )

    client = OpenAI()

    all_segments: list[tuple[float, float, str]] = []
    full_text_parts: list[str] = []
    language: str | None = None

    for chunk_idx, chunk in enumerate(chunks):
        with tempfile.NamedTemporaryFile(suffix=chunk.suffix, delete=False) as tmp:
            tmp.write(chunk.data)
            tmp_path = tmp.name

        try:
            with open(tmp_path, "rb") as audio_file:
                response = client.audio.transcriptions.create(
                    model="whisper-1",
                    file=audio_file,
                    response_format="verbose_json",
                )
        finally:
            os.unlink(tmp_path)

        if language is None:
            language = getattr(response, "language", None)

        segments = response.segments or []
        for seg in segments:
            start = _get(seg, "start") + chunk.start_offset
            end = _get(seg, "end") + chunk.start_offset
            text = _get(seg, "text").strip()
            all_segments.append((start, end, text))
            full_text_parts.append(text)

        logger.info(
            f"Chunk {chunk_idx + 1}/{len(chunks)} transcribed "
            f"({len(segments)} segments, offset={chunk.start_offset:.1f}s)"
        )

    full_text = " ".join(full_text_parts)

    transcript = Transcript(
        material_id=material_id,
        content=full_text,
        language=language or "en",
    )
    db.add(transcript)
    db.commit()
    db.refresh(transcript)

    for i, (start, end, text) in enumerate(all_segments):
        db.add(
            TranscriptSegment(
                transcript_id=transcript.id,
                index=i,
                start_time=start,
                end_time=end,
                text=text,
            )
        )
    db.commit()

    logger.info(
        f"Transcription complete — {len(all_segments)} segments saved "
        f"(material_id={material_id})"
    )
    return transcript

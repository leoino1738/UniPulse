import logging
import tempfile
import os

from openai import OpenAI
from sqlmodel import Session, select

from models.content import Transcript, TranscriptSegment

logger = logging.getLogger(__name__)

WHISPER_MAX_BYTES = 25 * 1024 * 1024  # 25MB Whisper API limit


def transcribe(file_url: str, material_id: int, db: Session) -> Transcript:
    """Download audio from Spaces, transcribe via Whisper, save segments to DB."""

    # Return existing transcript if already processed
    existing = db.exec(select(Transcript).where(Transcript.material_id == material_id)).first()
    if existing:
        logger.info(f"Transcript already exists for material {material_id}, skipping Whisper call")
        return existing

    from services.storage_service import StorageService
    from config import settings

    prefix = f"{settings.SPACES_ENDPOINT}/{settings.SPACES_BUCKET}/"
    key = file_url.removeprefix(prefix)

    logger.info(f"Downloading audio file: {key}")
    file_bytes = StorageService().download_file(key)

    if len(file_bytes) > WHISPER_MAX_BYTES:
        raise ValueError(f"Audio file exceeds Whisper 25MB limit ({len(file_bytes)} bytes)")

    logger.info(f"Sending to Whisper API (material_id={material_id})")
    client = OpenAI()

    suffix = os.path.splitext(key)[-1] or ".mp3"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(file_bytes)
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

    def get(seg, key):
        return seg[key] if isinstance(seg, dict) else getattr(seg, key)

    segments = response.segments or []
    full_text = " ".join(get(seg, "text").strip() for seg in segments)

    transcript = Transcript(
        material_id=material_id,
        content=full_text,
        language=getattr(response, "language", None) or "en",
    )
    db.add(transcript)
    db.commit()
    db.refresh(transcript)

    for i, seg in enumerate(segments):
        db.add(TranscriptSegment(
            transcript_id=transcript.id,
            index=i,
            start_time=get(seg, "start"),
            end_time=get(seg, "end"),
            text=get(seg, "text").strip(),
        ))
    db.commit()

    logger.info(f"Transcription complete — {len(segments)} segments saved (material_id={material_id})")
    return transcript

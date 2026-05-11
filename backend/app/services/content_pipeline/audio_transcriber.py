import logging
import tempfile
import os

from openai import OpenAI
from sqlmodel import Session

from models.content import Transcript, TranscriptSegment

logger = logging.getLogger(__name__)

WHISPER_MAX_BYTES = 25 * 1024 * 1024  # 25MB Whisper API limit


def transcribe(file_url: str, material_id: int, db: Session) -> Transcript:
    """Download audio from Spaces, transcribe via Whisper, save segments to DB."""
    from services.storage_service import StorageService

    # Extract the storage key from the full URL
    # file_url format: https://syd1.digitaloceanspaces.com/unipulse/materials/1/file.mp3
    from config import settings
    prefix = f"{settings.SPACES_ENDPOINT}/{settings.SPACES_BUCKET}/"
    key = file_url.removeprefix(prefix)

    # Step 1: Download from Spaces
    logger.info(f"Downloading audio file: {key}")
    file_bytes = StorageService().download_file(key)

    if len(file_bytes) > WHISPER_MAX_BYTES:
        raise ValueError(f"Audio file exceeds Whisper 25MB limit ({len(file_bytes)} bytes)")

    # Step 2: Call Whisper API using a temp file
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
                response_format="verbose_json",  # returns timestamped segments
            )
    finally:
        os.unlink(tmp_path)

    # Step 3: Save Transcript parent row
    full_text = " ".join(seg.text.strip() for seg in response.segments)
    transcript = Transcript(
        material_id=material_id,
        content=full_text,
        language=response.language or "en",
    )
    db.add(transcript)
    db.commit()
    db.refresh(transcript)

    # Step 4: Save each timestamped segment
    for i, seg in enumerate(response.segments):
        db.add(TranscriptSegment(
            transcript_id=transcript.id,
            index=i,
            start_time=seg.start,
            end_time=seg.end,
            text=seg.text.strip(),
        ))
    db.commit()

    logger.info(f"Transcription complete — {len(response.segments)} segments saved (material_id={material_id})")
    return transcript

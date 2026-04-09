import io
import logging
from pptx import Presentation

logger = logging.getLogger(__name__)

def extract_slides(file_url: str) -> str:
    """Extract text and speaker notes from a PPTX stored in DigitalOcean Spaces."""
    pptx_bytes = _download_slides(file_url)
    return _extract_text_from_bytes(pptx_bytes)


def _download_slides(file_url: str) -> bytes:
    """Download PPTX bytes from Spaces using the storage service."""
    from services.storage_service import StorageService
    from config import settings

    storage = StorageService()
    key = _url_to_key(file_url, settings)
    logger.info(f"Downloading PPTX: {key}")
    return storage.download_file(key)


def _url_to_key(file_url: str, settings) -> str:
    """Convert a full Spaces URL to a storage key."""
    prefix = f"{settings.SPACES_ENDPOINT}/{settings.SPACES_BUCKET}/"
    if file_url.startswith(prefix):
        return file_url[len(prefix):]
    return file_url


def _extract_text_from_bytes(pptx_bytes: bytes) -> str:
    """Extract text and speaker notes from raw PPTX bytes."""
    try:
        prs = Presentation(io.BytesIO(pptx_bytes))
        slides_text = []
        empty_slides = 0

        for i, slide in enumerate(prs.slides):
            slide_parts = []

            # Extract text from all shapes
            for shape in slide.shapes:
                if shape.has_text_frame:
                    text = shape.text_frame.text.strip()
                    if text:
                        slide_parts.append(text)

            # Extract speaker notes
            if slide.has_notes_slide:
                notes = slide.notes_slide.notes_text_frame.text.strip()
                if notes:
                    slide_parts.append(f"[Notes]: {notes}")

            if slide_parts:
                slides_text.append(f"[Slide {i + 1}]\n" + "\n".join(slide_parts))
            else:
                empty_slides += 1

        if empty_slides > 0:
            logger.warning(
                f"PPTX had {empty_slides}/{len(prs.slides)} slides with no extractable text"
            )

        full_text = "\n\n".join(slides_text)

        if not full_text.strip():
            logger.warning("PPTX produced no text output")
            return ""

        logger.info(
            f"Extracted {len(slides_text)} slides of text "
            f"({len(full_text)} chars, {empty_slides} empty slides skipped)"
        )
        return full_text

    except Exception as e:
        logger.error(f"Failed to parse PPTX: {e}")
        raise RuntimeError(f"Corrupted or unreadable PPTX: {e}")

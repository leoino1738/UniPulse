import base64
import logging
import os

from openai import OpenAI

from services.ai.ai_config import MODELS

logger = logging.getLogger(__name__)

EXTRACTION_PROMPT = (
    "This is an image of university course material (e.g. a scanned page, slide, "
    "diagram, or handwritten notes). Extract all readable text verbatim and "
    "describe any diagrams, charts, tables, or equations it contains. Preserve "
    "the structure where possible. Respond with the extracted content only — no "
    "preamble or commentary."
)

# image/jpg is non-standard but some browsers/clients send it.
_EXT_TO_MIME = {
    "jpg": "jpeg",
    "jpeg": "jpeg",
    "png": "png",
    "webp": "webp",
    "gif": "gif",
}


def extract_image_text(file_url: str) -> str:
    """Download an image from object storage and extract its text/content using
    an OpenAI vision model (consistent with the tutor's image handling)."""
    from services.storage_service import StorageService
    from config import settings

    prefix = f"{settings.SPACES_ENDPOINT}/{settings.SPACES_BUCKET}/"
    key = file_url.removeprefix(prefix)

    logger.info(f"Downloading image file: {key}")
    file_bytes = StorageService().download_file(key)

    ext = os.path.splitext(key)[-1].lower().lstrip(".")
    mime = _EXT_TO_MIME.get(ext, "png")
    b64 = base64.b64encode(file_bytes).decode()
    data_url = f"data:image/{mime};base64,{b64}"

    client = OpenAI()
    response = client.chat.completions.create(
        model=MODELS["standard"],  # gpt-4o (vision-capable)
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": EXTRACTION_PROMPT},
                    {"type": "image_url", "image_url": {"url": data_url}},
                ],
            }
        ],
        max_tokens=2048,
    )

    text = (response.choices[0].message.content or "").strip()
    logger.info(f"Extracted {len(text)} chars from image {key}")
    return text

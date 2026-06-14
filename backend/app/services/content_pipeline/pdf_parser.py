import io
import logging

import pdfplumber

logger = logging.getLogger(__name__)

# Skip PDFs with more pages than this to avoid memory issues
MAX_PAGES = 500


def extract_pdf(file_url: str) -> str:
    """Extract text from a PDF stored in DigitalOcean Spaces.

    Downloads the file, then extracts text page by page using pdfplumber.

    Edge cases handled:
    - Scanned PDFs (no extractable text) → logs warning, returns empty string
    - Corrupted files → logs error, raises RuntimeError
    - Large files (>MAX_PAGES) → extracts first MAX_PAGES only, logs warning
    """
    pdf_bytes = _download_pdf(file_url)
    return _extract_text_from_bytes(pdf_bytes)


def _download_pdf(file_url: str) -> bytes:
    """Download PDF bytes from Spaces using the storage service."""
    from services.storage_service import StorageService

    # Extract the key from the full URL
    # URL format: https://syd1.digitaloceanspaces.com/unipulse/materials/...
    storage = StorageService()
    key = _url_to_key(file_url)
    logger.info(f"Downloading PDF: {key}")
    return storage.download_file(key)


def _url_to_key(file_url: str) -> str:
    """Convert a full Spaces URL to a storage key.

    e.g. 'https://syd1.digitaloceanspaces.com/unipulse/materials/1/doc.pdf'
       → 'materials/1/doc.pdf'
    """
    from config import settings

    prefix = f"{settings.SPACES_ENDPOINT}/{settings.SPACES_BUCKET}/"
    if file_url.startswith(prefix):
        return file_url[len(prefix) :]
    # Fallback: assume the URL is already a key (e.g. "pending/doc.pdf")
    return file_url


def _extract_text_from_bytes(pdf_bytes: bytes) -> str:
    """Extract text from raw PDF bytes. Core extraction logic."""
    try:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            total_pages = len(pdf.pages)

            if total_pages > MAX_PAGES:
                logger.warning(
                    f"PDF has {total_pages} pages, extracting first {MAX_PAGES} only"
                )
                pages = pdf.pages[:MAX_PAGES]
            else:
                pages = pdf.pages

            extracted_pages = []
            empty_pages = 0

            for i, page in enumerate(pages):
                text = page.extract_text()
                if text and text.strip():
                    extracted_pages.append(f"[Page {i + 1}]\n{text}")
                else:
                    empty_pages += 1

            # If most pages have no text, it's likely a scanned PDF
            if empty_pages > 0 and empty_pages >= len(pages) * 0.8:
                logger.warning(
                    f"PDF appears to be scanned — {empty_pages}/{len(pages)} "
                    f"pages had no extractable text. OCR not supported yet."
                )

            full_text = "\n\n".join(extracted_pages)

            if not full_text.strip():
                logger.warning("PDF produced no text output")
                return ""

            logger.info(
                f"Extracted {len(extracted_pages)} pages of text "
                f"({len(full_text)} chars, {empty_pages} empty pages skipped)"
            )
            return full_text

    except Exception as e:
        logger.error(f"Failed to parse PDF: {e}")
        raise RuntimeError(f"Corrupted or unreadable PDF: {e}")

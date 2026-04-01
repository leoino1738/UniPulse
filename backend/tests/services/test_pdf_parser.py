from unittest.mock import patch

import pytest

from services.content_pipeline.pdf_parser import (
    _extract_text_from_bytes,
    _url_to_key,
)


def _make_pdf_bytes(pages_text: list[str]) -> bytes:
    """Create a minimal PDF in memory with given page texts using pdfplumber's
    underlying reportlab. Falls back to fpdf2 if available."""
    try:
        from fpdf import FPDF
    except ImportError:
        pytest.skip("fpdf2 not installed — needed to generate test PDFs")

    pdf = FPDF()
    for text in pages_text:
        pdf.add_page()
        if text:
            pdf.set_font("Helvetica", size=12)
            pdf.multi_cell(0, 10, text)
    return bytes(pdf.output())


def test_url_to_key_full_url():
    """Convert full Spaces URL to storage key."""
    with patch("services.content_pipeline.pdf_parser.settings") as mock_settings:
        mock_settings.SPACES_ENDPOINT = "https://syd1.digitaloceanspaces.com"
        mock_settings.SPACES_BUCKET = "unipulse"
        url = "https://syd1.digitaloceanspaces.com/unipulse/materials/1/doc.pdf"
        assert _url_to_key(url) == "materials/1/doc.pdf"


def test_url_to_key_already_key():
    """If URL is already a key, return as-is."""
    with patch("services.content_pipeline.pdf_parser.settings") as mock_settings:
        mock_settings.SPACES_ENDPOINT = "https://syd1.digitaloceanspaces.com"
        mock_settings.SPACES_BUCKET = "unipulse"
        assert _url_to_key("pending/doc.pdf") == "pending/doc.pdf"


def test_extract_text_from_valid_pdf():
    """Extract text from a simple PDF with content."""
    pdf_bytes = _make_pdf_bytes(["Hello world", "Page two content"])
    result = _extract_text_from_bytes(pdf_bytes)
    assert "Hello world" in result
    assert "Page two content" in result


def test_extract_text_empty_pdf():
    """PDF with blank pages returns empty string."""
    pdf_bytes = _make_pdf_bytes(["", ""])
    result = _extract_text_from_bytes(pdf_bytes)
    assert result == ""


def test_extract_text_corrupted_pdf():
    """Corrupted bytes should raise RuntimeError."""
    with pytest.raises(RuntimeError, match="Corrupted or unreadable PDF"):
        _extract_text_from_bytes(b"not a pdf at all")


def test_extract_text_scanned_pdf_warning(caplog):
    """PDF where most pages are empty should log a scanned warning."""
    # 5 blank pages + 0 text pages = looks scanned
    pdf_bytes = _make_pdf_bytes(["", "", "", "", ""])
    with caplog.at_level("WARNING"):
        result = _extract_text_from_bytes(pdf_bytes)
    assert result == ""
    assert "scanned" in caplog.text.lower() or "no text" in caplog.text.lower()

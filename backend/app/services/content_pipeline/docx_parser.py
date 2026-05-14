import io
import logging
from typing import Optional

from docx import Document
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph

logger = logging.getLogger(__name__)

MAX_PARAGRAPHS = 2000


def extract_docx(file_url: str) -> str:
    """Extract structured text from a DOCX."""
    docx_bytes = _download_docx(file_url)
    return _extract_text_from_bytes(docx_bytes)


def _download_docx(file_url: str) -> bytes:
    from services.storage_service import StorageService
    from config import settings

    storage = StorageService()
    key = _url_to_key(file_url, settings)
    logger.info(f"Downloading DOCX: {key}")
    return storage.download_file(key)


def _url_to_key(file_url: str, settings) -> str:
    prefix = f"{settings.SPACES_ENDPOINT}/{settings.SPACES_BUCKET}/"
    if file_url.startswith(prefix):
        return file_url[len(prefix):]
    return file_url


def _extract_text_from_bytes(docx_bytes: bytes) -> str:
    try:
        doc = Document(io.BytesIO(docx_bytes))
        sections = []
        current_lines = []
        current_heading = None
        para_count = 0
        truncated = False

        for block in _iter_body_items(doc):
            if isinstance(block, Paragraph):
                para_count += 1
                if para_count > MAX_PARAGRAPHS:
                    logger.warning(
                        f"DOCX exceeds {MAX_PARAGRAPHS} paragraphs, truncating"
                    )
                    truncated = True
                    break

                style_name = block.style.name if block.style else "Normal"

                # Heading 1 → flush previous section, start a new one
                if style_name == "Heading 1":
                    raw = block.text.strip()
                    if raw:
                        if current_lines or current_heading:
                            sections.append(_build_section(current_heading, current_lines))
                        current_heading = f"[Section: {raw}]"
                        current_lines = []
                    continue

                line = _format_paragraph(block)
                if line:
                    current_lines.append(line)

            elif isinstance(block, Table):
                table_text = _format_table(block)
                if table_text:
                    current_lines.append(table_text)

        # Flush the last section
        if current_lines or current_heading:
            sections.append(_build_section(current_heading, current_lines))

        full_text = "\n\n".join(sections)

        if not full_text.strip():
            logger.warning("DOCX produced no text output")
            return ""

        logger.info(
            f"Extracted {len(sections)} sections "
            f"({len(full_text)} chars, {para_count} paragraphs"
            + (", truncated" if truncated else "")
            + ")"
        )
        return full_text

    except Exception as e:
        logger.error(f"Failed to parse DOCX: {e}")
        raise RuntimeError(f"Corrupted or unreadable DOCX: {e}")


def _iter_body_items(doc):
    """Yield Paragraph and Table objects from the document body in document order."""
    for child in doc.element.body:
        if child.tag == qn("w:p"):
            yield Paragraph(child, doc)
        elif child.tag == qn("w:tbl"):
            yield Table(child, doc)


def _format_paragraph(para) -> Optional[str]:
    """Format a single paragraph, preserving style and inline formatting."""
    style_name = para.style.name if para.style else "Normal"
    raw_text = para.text.strip()

    if not raw_text:
        return None

    # Sub-headings (Heading 2, 3, …) — keep inside the current section
    if style_name.startswith("Heading"):
        level = _heading_level(style_name)
        return f"{'#' * level} {raw_text}"

    # Bullet lists
    if "List Bullet" in style_name:
        return f"• {_format_runs(para) or raw_text}"

    # Numbered lists
    if "List Number" in style_name:
        return f"- {_format_runs(para) or raw_text}"

    # Normal paragraphs — reconstruct with inline bold/italic markers
    return _format_runs(para) or raw_text


def _format_runs(para) -> Optional[str]:
    """Reconstruct paragraph text with **bold** and _italic_ markers from runs."""
    parts = []
    for run in para.runs:
        text = run.text
        if not text:
            continue
        if run.bold and run.italic:
            text = f"***{text}***"
        elif run.bold:
            text = f"**{text}**"
        elif run.italic:
            text = f"_{text}_"
        parts.append(text)
    result = "".join(parts).strip()
    return result if result else None


def _heading_level(style_name: str) -> int:
    """Parse the numeric level from a style name like 'Heading 2' → 2."""
    parts = style_name.split()
    if len(parts) == 2 and parts[1].isdigit():
        return int(parts[1])
    return 1


def _format_table(table) -> Optional[str]:
    """Format a table as a markdown-style grid with a [Table] marker."""
    try:
        if not table.rows:
            return None

        rows = []
        for row in table.rows:
            cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
            rows.append("| " + " | ".join(cells) + " |")

        if len(rows) > 1:
            col_count = len(table.columns)
            separator = "| " + " | ".join(["---"] * col_count) + " |"
            rows.insert(1, separator)

        return "[Table]\n" + "\n".join(rows)

    except Exception as e:
        logger.warning(f"Could not format table: {e}")
        return None


def _build_section(heading: Optional[str], lines: list) -> str:
    content = "\n".join(lines)
    if heading:
        return f"{heading}\n{content}"
    return content

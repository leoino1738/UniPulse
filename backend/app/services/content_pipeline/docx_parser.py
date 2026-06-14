import io
import logging

from docx import Document
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph

logger = logging.getLogger(__name__)


def extract_docx(file_url: str) -> str:
    """Extract structured text from a DOCX stored in DigitalOcean Spaces."""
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
    """Extract text, tables, lists, and heading structure from raw DOCX bytes.

    Output format mirrors slide_parser: each heading-delimited section becomes
    a [Section N] block that the chunker can split on.
    """
    try:
        doc = Document(io.BytesIO(docx_bytes))

        sections: list[str] = []
        section_num = 0
        current_heading: str | None = None
        current_lines: list[str] = []

        def flush():
            nonlocal section_num, current_heading
            content = "\n".join(current_lines).strip()
            if content or current_heading:
                section_num += 1
                heading = current_heading or f"Section {section_num}"
                block = f"[Section {section_num}]\n{heading}"
                if content:
                    block += f"\n{content}"
                sections.append(block)
            current_lines.clear()
            current_heading = None

        for element in doc.element.body:
            tag = element.tag.split("}")[-1] if "}" in element.tag else element.tag

            if tag == "p":
                para = Paragraph(element, doc)
                style = (para.style.name or "") if para.style else ""

                if _is_heading(style):
                    flush()
                    current_heading = para.text.strip()
                else:
                    line = _format_paragraph(para, style)
                    if line:
                        current_lines.append(line)

            elif tag == "tbl":
                table = Table(element, doc)
                table_text = _format_table(table)
                if table_text:
                    current_lines.append(table_text)

        flush()

        if not sections:
            logger.warning("DOCX produced no text output")
            return ""

        full_text = "\n\n".join(sections)
        logger.info(
            f"Extracted {len(sections)} sections from DOCX ({len(full_text)} chars)"
        )
        return full_text

    except Exception as e:
        logger.error(f"Failed to parse DOCX: {e}")
        raise RuntimeError(f"Corrupted or unreadable DOCX: {e}")


def _is_heading(style_name: str) -> bool:
    lower = style_name.lower()
    return "heading" in lower or lower == "title"


def _format_paragraph(para: Paragraph, style_name: str) -> str:
    """Return formatted paragraph text with inline bold/italic markers and list prefixes."""
    is_list = "list" in style_name.lower() or _has_list_numpr(para)

    parts: list[str] = []
    for run in para.runs:
        text = run.text
        if not text:
            continue
        if run.bold and run.italic:
            text = f"***{text}***"
        elif run.bold:
            text = f"**{text}**"
        elif run.italic:
            text = f"*{text}*"
        parts.append(text)

    line = "".join(parts).strip()
    if not line:
        return ""

    if is_list:
        indent = _list_indent(para)
        return "  " * indent + "- " + line

    return line


def _has_list_numpr(para: Paragraph) -> bool:
    return para._p.find(qn("w:numPr")) is not None


def _list_indent(para: Paragraph) -> int:
    try:
        numPr = para._p.find(qn("w:numPr"))
        if numPr is not None:
            ilvl = numPr.find(qn("w:ilvl"))
            if ilvl is not None:
                return int(ilvl.get(qn("w:val"), 0))
    except Exception:
        pass
    return 0


def _format_table(table: Table) -> str:
    """Render a DOCX table as pipe-separated rows prefixed with [Table]."""
    rows: list[str] = []
    for row in table.rows:
        cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
        # python-docx repeats merged cell text — deduplicate adjacent identical cells
        deduped: list[str] = []
        for i, cell in enumerate(cells):
            if i == 0 or cell != cells[i - 1]:
                deduped.append(cell)
        rows.append(" | ".join(deduped))

    if not rows:
        return ""

    # Insert a separator line after the header row
    if len(rows) > 1:
        rows.insert(1, "-" * max(len(rows[0]), 3))

    return "[Table]\n" + "\n".join(rows)

"""Split extracted text into logical chunks for downstream AI processing.

PPTX: split on [Slide N] markers produced by slide_parser.
PDF: split on heading patterns (ALL CAPS, numbered sections); fall back
to [Page N] markers when no headings are found.
"""
import logging
import re
from dataclasses import dataclass, field
from typing import List

from models.content import MaterialType

logger = logging.getLogger(__name__)

_SLIDE_MARKER = re.compile(r"^\[Slide (\d+)\]\s*$", re.MULTILINE)
_PAGE_MARKER = re.compile(r"^\[Page (\d+)\]\s*$", re.MULTILINE)
_SECTION_MARKER = re.compile(r"^\[Section (\d+)\]\s*$", re.MULTILINE)
_NUMBERED_HEADING = re.compile(r"^\s*(\d+(?:\.\d+)*\.?)\s+(.{3,80})$")
_ALLCAPS_HEADING = re.compile(r"^\s*([A-Z][A-Z0-9 \-:&,'/]{3,80})\s*$")


@dataclass
class ChunkData:
    title: str
    content: str
    source_slide_numbers: List[int] = field(default_factory=list)


def chunk_text(text: str, material_type: MaterialType) -> List[ChunkData]:
    if not text or not text.strip():
        return []

    if material_type == MaterialType.SLIDES:
        return _chunk_slides(text)
    if material_type == MaterialType.PDF:
        return _chunk_pdf(text)
    if material_type == MaterialType.DOCX:
        return _chunk_docx(text)
    # Lecture recordings / other: one chunk, no source numbers
    return [ChunkData(title=_first_line(text) or "Content", content=text.strip())]


def _chunk_slides(text: str) -> List[ChunkData]:
    sections = _split_by_marker(text, _SLIDE_MARKER)
    if not sections:
        return [ChunkData(title="Slides", content=text.strip())]

    chunks: List[ChunkData] = []
    for num, body in sections:
        body = body.strip()
        if not body:
            continue
        title = _first_line(body) or f"Slide {num}"
        chunks.append(
            ChunkData(title=title, content=body, source_slide_numbers=[num])
        )
    logger.info(f"Chunked PPTX into {len(chunks)} chunks")
    return chunks


def _chunk_docx(text: str) -> List[ChunkData]:
    sections = _split_by_marker(text, _SECTION_MARKER)
    if not sections:
        return [ChunkData(title=_first_line(text) or "Document", content=text.strip())]

    chunks: List[ChunkData] = []
    for num, body in sections:
        body = body.strip()
        if not body:
            continue
        title = _first_line(body) or f"Section {num}"
        chunks.append(ChunkData(title=title, content=body, source_slide_numbers=[num]))
    logger.info(f"Chunked DOCX into {len(chunks)} chunks")
    return chunks


def _chunk_pdf(text: str) -> List[ChunkData]:
    pages = _split_by_marker(text, _PAGE_MARKER)
    if not pages:
        # No page markers found — treat as one chunk
        return [ChunkData(title=_first_line(text) or "Document", content=text.strip())]

    heading_chunks = _chunk_pdf_by_headings(pages)
    if heading_chunks:
        logger.info(f"Chunked PDF into {len(heading_chunks)} chunks by headings")
        return heading_chunks

    # Fallback: one chunk per page
    chunks: List[ChunkData] = []
    for num, body in pages:
        body = body.strip()
        if not body:
            continue
        chunks.append(
            ChunkData(
                title=_first_line(body) or f"Page {num}",
                content=body,
                source_slide_numbers=[num],
            )
        )
    logger.info(f"Chunked PDF into {len(chunks)} chunks by pages (no headings found)")
    return chunks


def _chunk_pdf_by_headings(pages: List[tuple]) -> List[ChunkData]:
    """Split PDF by heading lines. Returns [] if no reliable headings detected."""
    all_lines: List[tuple] = []  # (page_num, line)
    for page_num, body in pages:
        for line in body.splitlines():
            all_lines.append((page_num, line))

    heading_indices = [
        i for i, (_, line) in enumerate(all_lines) if _looks_like_heading(line)
    ]
    # Require at least 2 headings to trust the pattern
    if len(heading_indices) < 2:
        return []

    chunks: List[ChunkData] = []
    for idx, start in enumerate(heading_indices):
        end = heading_indices[idx + 1] if idx + 1 < len(heading_indices) else len(all_lines)
        section_lines = all_lines[start:end]
        if not section_lines:
            continue
        title = section_lines[0][1].strip()
        body_lines = [line for _, line in section_lines[1:] if line.strip()]
        content = "\n".join(body_lines).strip()
        if not content:
            content = title  # heading-only section
        source_pages = sorted({p for p, line in section_lines if line.strip()})
        chunks.append(
            ChunkData(title=title, content=content, source_slide_numbers=source_pages)
        )
    return chunks


def _looks_like_heading(line: str) -> bool:
    stripped = line.strip()
    if len(stripped) < 4 or len(stripped) > 80:
        return False
    if _NUMBERED_HEADING.match(stripped):
        return True
    if _ALLCAPS_HEADING.match(stripped) and any(c.isalpha() for c in stripped):
        return True
    return False


def _split_by_marker(text: str, marker: re.Pattern) -> List[tuple]:
    """Return list of (marker_number, body_text) tuples."""
    matches = list(marker.finditer(text))
    if not matches:
        return []
    sections = []
    for i, m in enumerate(matches):
        num = int(m.group(1))
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        sections.append((num, text[start:end]))
    return sections


def _first_line(text: str) -> str:
    for line in text.splitlines():
        stripped = line.strip()
        if stripped and not stripped.startswith("[Notes]"):
            return stripped[:80]
    return ""

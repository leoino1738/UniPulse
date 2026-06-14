from __future__ import annotations

import io
import re
from typing import Any

from fastapi import HTTPException


def extract_submission_text_and_structure(file_bytes: bytes, filename: str) -> tuple[str, dict[str, Any]]:
    ext = filename.lower().rsplit(".", 1)[-1]
    try:
        if ext == "docx":
            paragraphs = _extract_docx_paragraphs(file_bytes)
        elif ext == "pdf":
            paragraphs = _extract_pdf_paragraphs(file_bytes)
        elif ext == "txt":
            paragraphs = _split_text_into_paragraphs(file_bytes.decode("utf-8", errors="ignore"))
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")
    except HTTPException:
        raise
    except Exception as e:
        if ext == "pdf":
            raise HTTPException(status_code=400, detail="Could not extract text from PDF.") from e
        if ext == "docx":
            raise HTTPException(status_code=400, detail="Could not extract text from DOCX.") from e
        raise HTTPException(status_code=400, detail="Could not extract text from file.") from e

    text_content = "\n\n".join(p["text"] for p in paragraphs)
    structure = parse_document_structure(paragraphs)
    return text_content, structure


def extract_submission_structure_from_text(text_content: str) -> dict[str, Any]:
    paragraphs = _split_text_into_paragraphs(text_content)
    return parse_document_structure(paragraphs)


def format_document_structure_for_prompt(structure: dict[str, Any] | None) -> str:
    if not structure:
        return "No clear document structure detected."

    lines: list[str] = [
        f"Headings detected: {'yes' if structure.get('has_headings') else 'no'}",
        f"Paragraph count: {structure.get('paragraph_count', 0)}",
    ]

    for section in structure.get("sections", []):
        label = section.get("kind", "body").title()
        title = section.get("title") or label
        paragraphs = section.get("paragraphs", [])
        lines.append(f"{label}: {title}")
        for para in paragraphs[:3]:
            lines.append(f"- {para}")
        if len(paragraphs) > 3:
            lines.append(f"- ... {len(paragraphs) - 3} more paragraphs")

    return "\n".join(lines)


def parse_document_structure(paragraphs: list[dict[str, str | None]]) -> dict[str, Any]:
    cleaned = [
        {
            "text": _normalize_text(p.get("text", "")),
            "style": (p.get("style") or "").strip() if p.get("style") else "",
        }
        for p in paragraphs
        if _normalize_text(p.get("text", ""))
    ]

    if not cleaned:
        return {
            "has_headings": False,
            "paragraph_count": 0,
            "sections": [],
            "intro": [],
            "body": [],
            "conclusion": [],
        }

    has_headings = any(_looks_like_heading(item["text"], item["style"]) for item in cleaned)
    if not has_headings:
        return _fallback_structure(cleaned)

    sections: list[dict[str, Any]] = []
    current = _new_section("body", "Body")

    for item in cleaned:
        if _looks_like_heading(item["text"], item["style"]):
            if current["paragraphs"]:
                sections.append(current)
            current = _new_section(_classify_heading(item["text"]), item["text"])
            continue
        current["paragraphs"].append(item["text"])

    if current["paragraphs"]:
        sections.append(current)

    if not sections:
        return _fallback_structure(cleaned)

    normalized_sections = [_normalize_section(section) for section in sections]
    return _sections_to_structure(normalized_sections, has_headings=True)


def _fallback_structure(paragraphs: list[dict[str, str]]) -> dict[str, Any]:
    texts = [item["text"] for item in paragraphs]
    if len(texts) == 1:
        sections = [_new_section("body", "Body", texts)]
    elif len(texts) == 2:
        sections = [
            _new_section("introduction", "Introduction", [texts[0]]),
            _new_section("conclusion", "Conclusion", [texts[1]]),
        ]
    else:
        sections = [
            _new_section("introduction", "Introduction", [texts[0]]),
            _new_section("body", "Body", texts[1:-1]),
            _new_section("conclusion", "Conclusion", [texts[-1]]),
        ]
    return _sections_to_structure(sections, has_headings=False)


def _sections_to_structure(sections: list[dict[str, Any]], has_headings: bool) -> dict[str, Any]:
    intro: list[str] = []
    body: list[str] = []
    conclusion: list[str] = []

    for section in sections:
        kind = section["kind"]
        if kind == "introduction":
            intro.extend(section["paragraphs"])
        elif kind == "conclusion":
            conclusion.extend(section["paragraphs"])
        else:
            body.extend(section["paragraphs"])

    return {
        "has_headings": has_headings,
        "paragraph_count": sum(len(section["paragraphs"]) for section in sections),
        "sections": sections,
        "intro": intro,
        "body": body,
        "conclusion": conclusion,
    }


def _normalize_section(section: dict[str, Any]) -> dict[str, Any]:
    return {
        "kind": section["kind"],
        "title": section["title"],
        "paragraphs": section["paragraphs"],
    }


def _new_section(kind: str, title: str, paragraphs: list[str] | None = None) -> dict[str, Any]:
    return {
        "kind": kind,
        "title": title,
        "paragraphs": paragraphs[:] if paragraphs else [],
    }


def _normalize_text(text: str) -> str:
    return " ".join(text.split()).strip()


def _split_text_into_paragraphs(text: str) -> list[dict[str, str]]:
    blocks = [block.strip() for block in re.split(r"\n\s*\n+", text.strip()) if block.strip()]
    return [{"text": _normalize_text(block), "style": ""} for block in blocks]


def _extract_docx_paragraphs(file_bytes: bytes) -> list[dict[str, str]]:
    from docx import Document

    doc = Document(io.BytesIO(file_bytes))
    paragraphs: list[dict[str, str]] = []
    for paragraph in doc.paragraphs:
        text = _normalize_text(paragraph.text)
        if not text:
            continue
        style_name = getattr(getattr(paragraph, "style", None), "name", "") or ""
        paragraphs.append({"text": text, "style": style_name})
    return paragraphs


def _extract_pdf_paragraphs(file_bytes: bytes) -> list[dict[str, str]]:
    import pdfplumber

    paragraphs: list[dict[str, str]] = []
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            paragraphs.extend(_split_text_into_paragraphs(text))
    return paragraphs


def _looks_like_heading(text: str, style_name: str) -> bool:
    lower_style = style_name.lower()
    text = text.strip()
    if not text:
        return False
    if "heading" in lower_style or "title" in lower_style:
        return True
    if text.endswith(":") and len(text) <= 100:
        return True
    if re.match(r"^\d+(\.\d+)*[\).]?\s+\S+", text):
        return True
    if len(text) <= 80 and text.isupper():
        return True
    lowered = text.lower()
    return lowered in {"intro", "introduction", "body", "conclusion", "conclusions"}


def _classify_heading(text: str) -> str:
    lowered = text.lower()
    if "intro" in lowered or "background" in lowered:
        return "introduction"
    if "conclusion" in lowered or "summary" in lowered or "closing" in lowered:
        return "conclusion"
    return "body"

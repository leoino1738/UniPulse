from __future__ import annotations

import json
import logging

from fastapi import HTTPException
from sqlmodel import Session, select

from models.content import CourseMaterial, Summary
from schemas.notes_schemas import CourseNotesListItem, NotesResponse, NoteSectionResponse
from services.ai.notes_generator import generate_notes

logger = logging.getLogger(__name__)


class NotesService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def generate(self, course_id: int, material_id: int) -> NotesResponse:
        """
        Generate structured study notes for a material. Idempotent — returns
        existing notes if already generated (stored in the Summary model).
        """
        material = self._fetch_material(material_id, course_id)

        existing = self.db.exec(
            select(Summary).where(Summary.material_id == material_id)
        ).first()
        if existing and self._has_sections(existing.content):
            return self._to_response(material, existing)

        if not material.extracted_text:
            raise HTTPException(
                status_code=400,
                detail="Material text not yet extracted — cannot generate notes",
            )

        ai_result = generate_notes(
            content=material.extracted_text[:6000],
            material_id=material_id,
        )

        sections_json = json.dumps([s.model_dump() for s in ai_result.sections])
        key_concepts_json = json.dumps(ai_result.key_concepts)

        if existing:
            existing.content = sections_json
            existing.key_concepts = key_concepts_json
            self.db.add(existing)
        else:
            existing = Summary(
                material_id=material_id,
                content=sections_json,
                key_concepts=key_concepts_json,
            )
            self.db.add(existing)

        self.db.commit()
        self.db.refresh(existing)

        logger.info(
            "NotesService: generated notes for material=%d course=%d sections=%d",
            material_id,
            course_id,
            len(ai_result.sections),
        )
        return self._to_response(material, existing)

    def get_for_course(self, course_id: int) -> list[CourseNotesListItem]:
        """Return a summary list of all notes generated for a course."""
        materials = self.db.exec(
            select(CourseMaterial).where(CourseMaterial.course_id == course_id)
        ).all()

        items: list[CourseNotesListItem] = []
        for mat in materials:
            summary = self.db.exec(
                select(Summary).where(Summary.material_id == mat.id)
            ).first()
            if summary is None or not self._has_sections(summary.content):
                continue

            sections = self._parse_sections(summary.content)
            items.append(
                CourseNotesListItem(
                    material_id=mat.id,
                    material_title=mat.title,
                    key_concepts=summary.key_concepts or "[]",
                    section_count=len(sections),
                )
            )

        return items

    # ── Private helpers ────────────────────────────────────────────────────────

    def _fetch_material(self, material_id: int, course_id: int) -> CourseMaterial:
        material = self.db.get(CourseMaterial, material_id)
        if material is None:
            raise HTTPException(status_code=404, detail="Material not found")
        if material.course_id != course_id:
            raise HTTPException(
                status_code=403,
                detail="Material does not belong to the specified course",
            )
        return material

    @staticmethod
    def _has_sections(content: str | None) -> bool:
        if not content:
            return False
        try:
            data = json.loads(content)
            return isinstance(data, list) and len(data) > 0
        except (json.JSONDecodeError, ValueError):
            return False

    @staticmethod
    def _parse_sections(content: str) -> list[dict]:
        try:
            data = json.loads(content)
            return data if isinstance(data, list) else []
        except (json.JSONDecodeError, ValueError):
            return []

    def _to_response(self, material: CourseMaterial, summary: Summary) -> NotesResponse:
        raw_sections = self._parse_sections(summary.content)
        sections = [
            NoteSectionResponse(
                heading=s.get("heading", ""),
                summary=s.get("summary", ""),
                key_terms=s.get("key_terms", []),
            )
            for s in raw_sections
        ]
        return NotesResponse(
            material_id=material.id,
            material_title=material.title,
            sections=sections,
            key_concepts=summary.key_concepts or "[]",
        )

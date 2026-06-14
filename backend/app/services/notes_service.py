from __future__ import annotations

import json
import logging
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlmodel import Session, select

from models.content import CourseMaterial, StudyNote
from models.course import Course, CourseUnit
from models.enrollment import Enrollment
from schemas.notes_schemas import (
    AllNotesListItem,
    CourseNotesListItem,
    CourseNotesUnitGroup,
    NotesResponse,
    NoteSectionResponse,
)
from services.ai.notes_generator import generate_notes

logger = logging.getLogger(__name__)


class NotesService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def generate(self, course_id: int, material_id: int) -> NotesResponse:
        """
        Generate structured study notes for a material. Idempotent — returns
        existing notes if already generated (stored in the StudyNote model).
        """
        material = self._fetch_material(material_id, course_id)

        existing = self.db.exec(
            select(StudyNote).where(StudyNote.material_id == material_id)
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
            existing.updated_at = datetime.now(timezone.utc)
            self.db.add(existing)
        else:
            existing = StudyNote(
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

    def get_for_course(self, course_id: int) -> list[CourseNotesUnitGroup]:
        """Return notes for a course grouped by course unit (M3-R6)."""
        materials = self.db.exec(
            select(CourseMaterial).where(CourseMaterial.course_id == course_id)
        ).all()

        unit_names = {
            u.id: u.name
            for u in self.db.exec(
                select(CourseUnit).where(CourseUnit.course_id == course_id)
            ).all()
        }

        grouped: dict[int | None, list[CourseNotesListItem]] = {}
        for mat in materials:
            note = self.db.exec(
                select(StudyNote).where(StudyNote.material_id == mat.id)
            ).first()
            if note is None or not self._has_sections(note.content):
                continue

            sections = self._parse_sections(note.content)
            grouped.setdefault(mat.unit_id, []).append(
                CourseNotesListItem(
                    material_id=mat.id,
                    material_title=mat.title,
                    key_concepts=note.key_concepts or "[]",
                    section_count=len(sections),
                    unit_id=mat.unit_id,
                    unit_name=unit_names.get(mat.unit_id),
                )
            )

        # Named units first (alphabetical), then any ungrouped notes last.
        def _sort_key(uid: int | None) -> tuple[int, str]:
            return (1, "") if uid is None else (0, unit_names.get(uid, ""))

        return [
            CourseNotesUnitGroup(
                unit_id=uid,
                unit_name=unit_names.get(uid) or "Ungrouped",
                notes=grouped[uid],
            )
            for uid in sorted(grouped, key=_sort_key)
        ]

    def get_all_for_user(self, user_id: int) -> list[AllNotesListItem]:
        """Return notes across every course the user owns or is enrolled in."""
        owned_course_ids = set(
            self.db.exec(select(Course.id).where(Course.owner_id == user_id)).all()
        )
        enrolled_course_ids = set(
            self.db.exec(
                select(Enrollment.course_id).where(Enrollment.user_id == user_id)
            ).all()
        )
        course_ids = owned_course_ids | enrolled_course_ids
        if not course_ids:
            return []

        courses = self.db.exec(select(Course).where(Course.id.in_(course_ids))).all()
        courses_by_id = {c.id: c for c in courses}

        unit_names = {
            u.id: u.name
            for u in self.db.exec(
                select(CourseUnit).where(CourseUnit.course_id.in_(course_ids))
            ).all()
        }

        materials = self.db.exec(
            select(CourseMaterial).where(CourseMaterial.course_id.in_(course_ids))
        ).all()

        items: list[AllNotesListItem] = []
        for mat in materials:
            summary = self.db.exec(
                select(StudyNote).where(StudyNote.material_id == mat.id)
            ).first()
            if summary is None or not self._has_sections(summary.content):
                continue

            course = courses_by_id.get(mat.course_id)
            if course is None:
                continue

            sections = self._parse_sections(summary.content)
            items.append(
                AllNotesListItem(
                    material_id=mat.id,
                    material_title=mat.title,
                    course_id=course.id,
                    course_code=course.code,
                    course_name=course.name,
                    key_concepts=summary.key_concepts or "[]",
                    section_count=len(sections),
                    has_user_edits=bool(summary.user_content),
                    updated_at=summary.updated_at,
                    unit_id=mat.unit_id,
                    unit_name=unit_names.get(mat.unit_id),
                )
            )

        items.sort(
            key=lambda i: i.updated_at or datetime.min.replace(tzinfo=timezone.utc),
            reverse=True,
        )
        return items

    def patch(
        self,
        material_id: int,
        course_id: int,
        user_content: str,
    ) -> NotesResponse:
        """Persist user-edited HTML for a material's notes."""
        material = self._fetch_material(material_id, course_id)
        summary = self.db.exec(
            select(StudyNote).where(StudyNote.material_id == material_id)
        ).first()
        if summary is None:
            raise HTTPException(
                status_code=404,
                detail="Notes have not been generated for this material yet",
            )

        summary.user_content = user_content
        summary.updated_at = datetime.now(timezone.utc)
        self.db.add(summary)
        self.db.commit()
        self.db.refresh(summary)

        logger.info(
            "NotesService: patched notes for material=%d course=%d size=%d",
            material_id,
            course_id,
            len(user_content),
        )
        return self._to_response(material, summary)

    def reset(self, material_id: int, course_id: int) -> NotesResponse:
        """Clear the user-edited content so the AI-generated version is shown."""
        material = self._fetch_material(material_id, course_id)
        summary = self.db.exec(
            select(StudyNote).where(StudyNote.material_id == material_id)
        ).first()
        if summary is None:
            raise HTTPException(
                status_code=404,
                detail="Notes have not been generated for this material yet",
            )

        summary.user_content = None
        summary.updated_at = datetime.now(timezone.utc)
        self.db.add(summary)
        self.db.commit()
        self.db.refresh(summary)

        logger.info(
            "NotesService: reset user notes for material=%d course=%d",
            material_id,
            course_id,
        )
        return self._to_response(material, summary)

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

    def _fetch_material_for_user(
        self,
        material_id: int,
        user_id: int,
    ) -> CourseMaterial:
        """Fetch a material by id and verify the user can access its course."""
        material = self.db.get(CourseMaterial, material_id)
        if material is None:
            raise HTTPException(status_code=404, detail="Material not found")

        course = self.db.get(Course, material.course_id)
        if course is None:
            raise HTTPException(status_code=404, detail="Course not found")

        if course.owner_id == user_id:
            return material

        enrollment = self.db.exec(
            select(Enrollment).where(
                Enrollment.user_id == user_id,
                Enrollment.course_id == course.id,
            )
        ).first()
        if enrollment is None:
            raise HTTPException(
                status_code=403,
                detail="You do not have access to this material",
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

    def _to_response(
        self, material: CourseMaterial, summary: StudyNote
    ) -> NotesResponse:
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
            user_content=summary.user_content,
        )

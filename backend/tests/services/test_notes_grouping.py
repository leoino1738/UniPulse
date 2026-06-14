"""Tests for notes grouped by course unit (WS5, M3-R6)."""

import json

from sqlmodel import Session

from models.content import CourseMaterial, MaterialType, ProcessingStatus, StudyNote
from models.course import Course, CourseUnit
from services.notes_service import NotesService

_SECTIONS = json.dumps([{"heading": "H", "summary": "S", "key_terms": ["t"]}])


def _setup(db: Session):
    course = Course(name="C", code="C1", university="U", semester="S1", owner_id=1)
    db.add(course)
    db.commit()
    db.refresh(course)

    u1 = CourseUnit(course_id=course.id, name="Week 1", order=1)
    u2 = CourseUnit(course_id=course.id, name="Week 2", order=2)
    db.add(u1)
    db.add(u2)
    db.commit()
    db.refresh(u1)
    db.refresh(u2)

    # Two materials in Week 1, one in Week 2, one ungrouped — all with notes.
    specs = [("a", u1.id), ("b", u1.id), ("c", u2.id), ("d", None)]
    for title, unit_id in specs:
        mat = CourseMaterial(
            course_id=course.id,
            unit_id=unit_id,
            title=title,
            type=MaterialType.PDF,
            file_url=f"https://s/{title}.pdf",
            processing_status=ProcessingStatus.COMPLETED,
            extracted_text="x",
        )
        db.add(mat)
        db.commit()
        db.refresh(mat)
        db.add(StudyNote(material_id=mat.id, content=_SECTIONS, key_concepts="[]"))
        db.commit()
    return course


def test_get_for_course_groups_by_unit(db_session: Session):
    course = _setup(db_session)
    groups = NotesService(db_session).get_for_course(course.id)

    # Two named units + one "Ungrouped" group.
    names = [g.unit_name for g in groups]
    assert names == ["Week 1", "Week 2", "Ungrouped"]

    week1 = groups[0]
    assert len(week1.notes) == 2
    assert all(n.unit_name == "Week 1" for n in week1.notes)

    ungrouped = groups[-1]
    assert ungrouped.unit_id is None
    assert len(ungrouped.notes) == 1


def test_get_all_for_user_includes_unit_name(db_session: Session):
    _setup(db_session)
    items = NotesService(db_session).get_all_for_user(user_id=1)
    by_title = {i.material_title: i for i in items}
    assert by_title["a"].unit_name == "Week 1"
    assert by_title["c"].unit_name == "Week 2"
    assert by_title["d"].unit_name is None

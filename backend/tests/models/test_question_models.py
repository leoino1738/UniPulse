from sqlmodel import Session, select

from models.course import Course
from models.content import CourseMaterial, MaterialType
from models.question import (
    Difficulty,
    GeneratedQuestion,
    QuestionSet,
    QuestionType,
)
from models.user import User


def _seed_course_and_material(db: Session) -> tuple[Course, CourseMaterial]:
    user = User(email="t@example.com", password_hash="x", name="Test User")
    db.add(user)
    db.commit()
    db.refresh(user)

    course = Course(
        owner_id=user.id, name="Algorithms", code="COMP3821",
        university="UNSW", semester="S1 2026",
    )
    db.add(course)
    db.commit()
    db.refresh(course)

    material = CourseMaterial(
        course_id=course.id, title="Week 1", type=MaterialType.PDF,
        file_url="materials/1/w1.pdf",
    )
    db.add(material)
    db.commit()
    db.refresh(material)
    return course, material


def test_question_set_persists(db_session: Session):
    course, _ = _seed_course_and_material(db_session)
    qs = QuestionSet(course_id=course.id, title="Week 1 Quiz")
    db_session.add(qs)
    db_session.commit()
    db_session.refresh(qs)

    assert qs.id is not None
    assert qs.created_at is not None
    fetched = db_session.exec(select(QuestionSet).where(QuestionSet.id == qs.id)).one()
    assert fetched.title == "Week 1 Quiz"
    assert fetched.course_id == course.id


def test_generated_question_links_to_set(db_session: Session):
    course, material = _seed_course_and_material(db_session)
    qs = QuestionSet(course_id=course.id, title="Practice")
    db_session.add(qs)
    db_session.commit()
    db_session.refresh(qs)

    q = GeneratedQuestion(
        course_id=course.id,
        source_material_id=material.id,
        set_id=qs.id,
        question_text="What is Big-O of binary search?",
        question_type=QuestionType.MULTIPLE_CHOICE,
        correct_answer="O(log n)",
        explanation="Each step halves the search space.",
        options='["O(1)", "O(log n)", "O(n)", "O(n log n)"]',
        difficulty=Difficulty.EASY,
    )
    db_session.add(q)
    db_session.commit()
    db_session.refresh(q)

    assert q.id is not None
    assert q.set_id == qs.id


def test_generated_question_set_id_is_optional(db_session: Session):
    course, material = _seed_course_and_material(db_session)
    q = GeneratedQuestion(
        course_id=course.id,
        source_material_id=material.id,
        question_text="Define a stack.",
        question_type=QuestionType.SHORT_ANSWER,
        correct_answer="LIFO data structure.",
    )
    db_session.add(q)
    db_session.commit()
    db_session.refresh(q)

    assert q.id is not None
    assert q.set_id is None
    assert q.difficulty == Difficulty.MEDIUM

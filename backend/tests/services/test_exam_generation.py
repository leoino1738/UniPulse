from types import SimpleNamespace
from unittest.mock import patch

from sqlmodel import select

from models.content import CourseMaterial, MaterialType, ProcessingStatus
from models.course import Course
from models.exam import ExamSectionQuestionType
from models.question import Difficulty, GeneratedQuestion, QuestionType
from models.user import User
from services.ai.ai_config import MODELS
from services.ai.question_generator import AIQuestion, generate_exam_questions
from services.exam_service import ExamService


def _seed_user_and_course(db_session):
    user = User(
        email="exam-tests@uni.edu.au",
        password_hash="hash",
        name="Exam Tests",
        university="UNSW",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    course = Course(
        name="Exam Course",
        code="EXAM101",
        university="UNSW",
        semester="2026-T1",
        owner_id=user.id,
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)
    return user, course


def _seed_completed_material(db_session, course_id: int, extracted_text: str = "Graphs and trees.") -> CourseMaterial:
    material = CourseMaterial(
        course_id=course_id,
        title="lecture.pdf",
        type=MaterialType.PDF,
        file_url="https://example.com/lecture.pdf",
        processing_status=ProcessingStatus.COMPLETED,
        extracted_text=extracted_text,
    )
    db_session.add(material)
    db_session.commit()
    db_session.refresh(material)
    return material


def _seed_generated_question(
    db_session,
    course_id: int,
    material_id: int,
    question_text: str,
    question_type: QuestionType = QuestionType.MULTIPLE_CHOICE,
):
    question = GeneratedQuestion(
        course_id=course_id,
        source_material_id=material_id,
        question_text=question_text,
        question_type=question_type,
        correct_answer="A",
        explanation="Because it is the correct answer.",
        options='["A", "B", "C", "D"]' if question_type == QuestionType.MULTIPLE_CHOICE else None,
        difficulty=Difficulty.MEDIUM,
        unit="Week 1",
    )
    db_session.add(question)
    db_session.commit()
    db_session.refresh(question)
    return question


def test_generate_exam_questions_uses_mc_prompt_and_fast_model():
    mock_response = SimpleNamespace(
        questions=[
            AIQuestion(
                question_text="What is a graph?",
                question_type="multiple_choice",
                difficulty="medium",
                options=["A", "B", "C", "D"],
                correct_answer="A",
                explanation="Graphs connect vertices and edges.",
            ),
            AIQuestion(
                question_text="Which data structure stores items in order?",
                question_type="multiple_choice",
                difficulty="medium",
                options=["Stack", "Queue", "Tree", "Graph"],
                correct_answer="B",
                explanation="Queues preserve order.",
            ),
        ]
    )

    with patch("services.ai.question_generator.load_prompt", side_effect=lambda name: f"prompt:{name}") as mock_load_prompt, \
         patch("services.ai.question_generator.call_ai", return_value=mock_response) as mock_call_ai:
        result = generate_exam_questions(
            content="Graph theory basics.",
            question_type="MC",
            count=2,
            difficulty="medium",
            section_name="Multiple Choice",
            marks_per_question=5,
        )

    assert len(result) == 2
    assert mock_load_prompt.call_args.args[0] == "exam_mc_system.txt"
    assert mock_call_ai.call_args.kwargs["system_prompt"] == "prompt:exam_mc_system.txt"
    assert mock_call_ai.call_args.kwargs["model"] == MODELS["fast"]
    assert "Multiple Choice" in mock_call_ai.call_args.kwargs["user_prompt"]
    assert "Marks per question: 5" in mock_call_ai.call_args.kwargs["user_prompt"]


def test_generate_exam_questions_uses_essay_prompt_and_standard_model():
    mock_response = SimpleNamespace(
        questions=[
            AIQuestion(
                question_text="Discuss how graph traversal algorithms work.",
                question_type="essay",
                difficulty="hard",
                options=[],
                correct_answer="An essay response should explain traversal methods and trade-offs.",
                explanation="Essay answers should be evaluated on depth and clarity.",
            )
        ]
    )

    with patch("services.ai.question_generator.load_prompt", side_effect=lambda name: f"prompt:{name}") as mock_load_prompt, \
         patch("services.ai.question_generator.call_ai", return_value=mock_response) as mock_call_ai:
        result = generate_exam_questions(
            content="Traversal basics.",
            question_type="essay",
            count=1,
            difficulty="hard",
            section_name="Essay Section",
            marks_per_question=12,
        )

    assert len(result) == 1
    assert mock_load_prompt.call_args.args[0] == "exam_essay_system.txt"
    assert mock_call_ai.call_args.kwargs["system_prompt"] == "prompt:exam_essay_system.txt"
    assert mock_call_ai.call_args.kwargs["model"] == MODELS["standard"]
    assert "Essay Section" in mock_call_ai.call_args.kwargs["user_prompt"]
    assert "Marks per question: 12" in mock_call_ai.call_args.kwargs["user_prompt"]


def test_generate_exam_questions_uses_short_answer_prompt_and_fast_model():
    mock_response = SimpleNamespace(
        questions=[
            AIQuestion(
                question_text="Define a queue.",
                question_type="short_answer",
                difficulty="easy",
                options=[],
                correct_answer="A queue is a FIFO data structure.",
                explanation="Short answers should be concise.",
            )
        ]
    )

    with patch("services.ai.question_generator.load_prompt", side_effect=lambda name: f"prompt:{name}") as mock_load_prompt, \
         patch("services.ai.question_generator.call_ai", return_value=mock_response) as mock_call_ai:
        result = generate_exam_questions(
            content="Queues and stacks.",
            question_type="short_answer",
            count=1,
            difficulty="easy",
            section_name="Short Answer",
            marks_per_question=3,
        )

    assert len(result) == 1
    assert mock_load_prompt.call_args.args[0] == "exam_short_answer_system.txt"
    assert mock_call_ai.call_args.kwargs["system_prompt"] == "prompt:exam_short_answer_system.txt"
    assert mock_call_ai.call_args.kwargs["model"] == MODELS["fast"]
    assert "Short Answer" in mock_call_ai.call_args.kwargs["user_prompt"]


def test_assemble_paper_keeps_questions_unique_across_sections(db_session):
    user, course = _seed_user_and_course(db_session)
    material = _seed_completed_material(db_session, course.id)
    q1 = _seed_generated_question(db_session, course.id, material.id, "What is a graph?")
    q2 = _seed_generated_question(db_session, course.id, material.id, "What is a tree?")

    service = ExamService(db_session)
    config = service.create_config(
        user_id=user.id,
        course_id=course.id,
        name="Mid-semester exam",
        total_marks=10,
        duration_minutes=60,
        sections=[
            {
                "name": "Section A",
                "instructions": "Answer one question",
                "question_type": "MC",
                "marks": 5,
                "question_count": 1,
                "weight": 50,
                "topic_ids": [],
            },
            {
                "name": "Section B",
                "instructions": "Answer one question",
                "question_type": "MC",
                "marks": 5,
                "question_count": 1,
                "weight": 50,
                "topic_ids": [],
            },
        ],
    )

    with patch("services.exam_service.random.choices", return_value=[q1, q1, q2]):
        paper = service._assemble_paper(config)

    assert paper["total_marks"] == 10
    assert paper["coverage"]["total_questions"] == 2
    ids = [
        question["id"]
        for section in paper["sections"]
        for question in section["questions"]
    ]
    assert len(ids) == 2
    assert len(set(ids)) == 2


def test_generate_uses_ai_gap_fill_when_question_pool_is_empty(db_session):
    user, course = _seed_user_and_course(db_session)
    material = _seed_completed_material(db_session, course.id, extracted_text="Tiny course note.")
    service = ExamService(db_session)
    config = service.create_config(
        user_id=user.id,
        course_id=course.id,
        name="Sparse-content exam",
        total_marks=5,
        duration_minutes=30,
        sections=[
            {
                "name": "Section A",
                "instructions": "Answer one question",
                "question_type": "MC",
                "marks": 5,
                "question_count": 1,
                "weight": 100,
                "topic_ids": [],
            }
        ],
    )

    ai_questions = [
        AIQuestion(
            question_text="What is the role of a graph in algorithms?",
            question_type="multiple_choice",
            difficulty="medium",
            options=["A", "B", "C", "D"],
            correct_answer="A",
            explanation="Graphs model relationships between nodes.",
        )
    ]

    with patch("services.ai.question_generator.generate_exam_questions", return_value=ai_questions) as mock_generate:
        paper = service.generate(config.id, user.id)

    assert mock_generate.called
    assert paper["sections"][0]["questions"][0]["generated_fresh"] is True
    assert paper["sections"][0]["questions"][0]["question_text"] == ai_questions[0].question_text

    saved_questions = db_session.exec(select(GeneratedQuestion)).all()
    assert len(saved_questions) == 1
    assert saved_questions[0].source_material_id == material.id

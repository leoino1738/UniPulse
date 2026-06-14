import pytest
from pydantic import ValidationError

from schemas.question_schemas import (
    GeneratedQuestionResponse,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
)

# ── GeneratedQuestionResponse ─────────────────────────────────────────────────

def test_valid_mc_question():
    q = GeneratedQuestionResponse(
        id=1, question_text="What is Big-O notation?",
        question_type="multiple_choice", difficulty="medium",
        options=["O(1)", "O(n)", "O(log n)", "O(n²)"],
        correct_answer="O(n)", explanation="Linear time.", unit=None,
        source_material_title="Week 9 Lecture",
    )
    assert q.question_type == "multiple_choice"
    assert len(q.options) == 4

def test_valid_short_answer_no_options():
    q = GeneratedQuestionResponse(
        id=2, question_text="Explain Dijkstra's algorithm.",
        question_type="short_answer", difficulty="hard",
        options=None, correct_answer="Shortest path algorithm.",
        explanation="Uses a priority queue.", unit=None,
        source_material_title="Week 9 Lecture",
    )
    assert q.options is None

def test_valid_essay_question():
    q = GeneratedQuestionResponse(
        id=3, question_text="Discuss the trade-offs between DFS and BFS.",
        question_type="essay", difficulty="hard",
        options=None, correct_answer="See explanation.",
        explanation="DFS uses less memory; BFS finds shortest path.", unit=None,
        source_material_title="Week 8 Lecture",
    )
    assert q.question_type == "essay"

def test_missing_question_text_raises():
    with pytest.raises(ValidationError):
        GeneratedQuestionResponse(
            id=1, question_type="essay", difficulty="easy",
            options=None, correct_answer="A.", explanation="E.", unit=None,
            source_material_title="L1",
        )

def test_missing_source_material_title_raises():
    with pytest.raises(ValidationError):
        GeneratedQuestionResponse(
            id=1, question_text="Q?", question_type="essay",
            difficulty="easy", options=None,
            correct_answer="A.", explanation="E.", unit=None,
        )

def test_id_must_be_int():
    with pytest.raises(ValidationError):
        GeneratedQuestionResponse(
            id="not-an-int", question_text="Q?",
            question_type="essay", difficulty="easy",
            options=None, correct_answer="A.", explanation="E.", unit=None,
            source_material_title="L1",
        )

def test_options_can_be_empty_list():
    q = GeneratedQuestionResponse(
        id=4, question_text="Q?", question_type="multiple_choice",
        difficulty="easy", options=[],
        correct_answer="A.", explanation="E.", unit=None,
        source_material_title="L1",
    )
    assert q.options == []

# ── QuestionGenerationResponse ────────────────────────────────────────────────

def test_question_generation_response_valid():
    q = GeneratedQuestionResponse(
        id=1, question_text="Q?", question_type="multiple_choice",
        difficulty="medium", options=["A", "B"],
        correct_answer="A.", explanation="E.", unit=None,
        source_material_title="L1",
    )
    r = QuestionGenerationResponse(questions=[q], count=1)
    assert r.count == 1
    assert len(r.questions) == 1

def test_empty_questions_list():
    r = QuestionGenerationResponse(questions=[], count=0)
    assert r.count == 0
    assert r.questions == []

def test_multiple_questions_in_response():
    questions = [
        GeneratedQuestionResponse(
            id=i, question_text=f"Q{i}?", question_type="short_answer",
            difficulty="easy", options=None,
            correct_answer="A.", explanation="E.", unit=None,
            source_material_title="L1",
        )
        for i in range(1, 4)
    ]
    r = QuestionGenerationResponse(questions=questions, count=3)
    assert r.count == 3
    assert len(r.questions) == 3

# ── QuestionGenerationRequest ─────────────────────────────────────────────────

def test_generation_request_valid():
    r = QuestionGenerationRequest(course_id=1, source_material_id=5, difficulty="hard", count=5)
    assert r.difficulty == "hard"
    assert r.count == 5

def test_generation_request_invalid_difficulty_raises():
    with pytest.raises(ValidationError):
        QuestionGenerationRequest(course_id=1, source_material_id=5, difficulty="extreme")

def test_generation_request_defaults():
    r = QuestionGenerationRequest(course_id=1, source_material_id=5)
    assert r.difficulty == "medium"
    assert r.count == 10
    assert r.question_types == ["multiple_choice", "short_answer"]

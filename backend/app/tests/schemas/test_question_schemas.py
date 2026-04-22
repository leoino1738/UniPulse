import pytest
from pydantic import ValidationError

from schemas.question_schemas import (
    AIQuestionOutput,
    GeneratedQuestionResponse,
    QuestionGenerationRequest,
)


def test_request_defaults():
    req = QuestionGenerationRequest(course_id=1)
    assert req.unit_id is None
    assert req.count == 10
    assert req.difficulty == "medium"


def test_request_rejects_invalid_difficulty():
    with pytest.raises(ValidationError):
        QuestionGenerationRequest(course_id=1, difficulty="impossible")


def test_generated_question_response_with_explanation():
    r = GeneratedQuestionResponse(
        id=1,
        question_text="What is Big-O of binary search?",
        question_type="multiple_choice",
        difficulty="easy",
        options=["O(1)", "O(log n)", "O(n)", "O(n log n)"],
        correct_answer="O(log n)",
        explanation="Each step halves the search space.",
        source_material_title="Week 2 Slides",
    )
    assert r.correct_answer == "O(log n)"
    assert r.explanation == "Each step halves the search space."


def test_generated_question_response_explanation_optional():
    r = GeneratedQuestionResponse(
        id=2,
        question_text="Define a stack.",
        question_type="short_answer",
        difficulty="medium",
        options=None,
        correct_answer="A LIFO data structure.",
        source_material_title="Week 3 Notes",
    )
    assert r.explanation is None


def test_ai_question_output_valid_mc():
    out = AIQuestionOutput(
        question_text="Which runs in O(1) average time?",
        question_type="multiple_choice",
        difficulty="medium",
        options=["Linear search", "Hash table lookup", "Bubble sort", "Merge sort"],
        correct_answer="Hash table lookup",
        explanation="Hash tables provide average O(1) access.",
    )
    assert out.question_type == "multiple_choice"
    assert len(out.options) == 4


def test_ai_question_output_valid_short_answer_without_options():
    out = AIQuestionOutput(
        question_text="What does LIFO stand for?",
        question_type="short_answer",
        difficulty="easy",
        correct_answer="Last In First Out",
    )
    assert out.options is None
    assert out.explanation is None


def test_ai_question_output_rejects_essay_type():
    with pytest.raises(ValidationError):
        AIQuestionOutput(
            question_text="Discuss stacks.",
            question_type="essay",
            difficulty="medium",
            correct_answer="n/a",
        )


def test_ai_question_output_rejects_invalid_difficulty():
    with pytest.raises(ValidationError):
        AIQuestionOutput(
            question_text="What is a queue?",
            question_type="short_answer",
            difficulty="very_hard",
            correct_answer="FIFO data structure.",
        )


def test_ai_question_output_rejects_missing_required_field():
    with pytest.raises(ValidationError):
        # Missing correct_answer
        AIQuestionOutput(
            question_text="What is a tree?",
            question_type="short_answer",
            difficulty="easy",
        )

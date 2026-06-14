"""The AI_STUB_MODE path: call_ai returns schema-valid stubs without OpenAI."""

import pytest

from services.ai.ai_stub import build_stub


def _call_ai_schemas():
    from schemas.content_schemas import SummaryResponse
    from schemas.feedback_schemas import FeedbackResponse as ResponseFeedback
    from services.ai.answer_scorer import ScoredAnswer
    from services.ai.feedback_generator import FeedbackResponse
    from services.ai.notes_generator import StudyNotesResponse
    from services.ai.question_generator import QuestionsResponse
    from services.content_pipeline.topic_extractor import TopicsResponse
    from services.flashcard_service import CardsResponse
    from services.tutor_service import TutorAIResponse

    return [
        SummaryResponse,
        ResponseFeedback,
        ScoredAnswer,
        FeedbackResponse,
        StudyNotesResponse,
        QuestionsResponse,
        TopicsResponse,
        CardsResponse,
        TutorAIResponse,
    ]


@pytest.mark.parametrize("schema", _call_ai_schemas())
def test_build_stub_produces_a_valid_instance(schema):
    """Every response schema can be stubbed into a validated instance."""
    instance = build_stub(schema)
    assert isinstance(instance, schema)


def test_feedback_stub_covers_all_rubric_criteria():
    """The FeedbackResponse override satisfies the all-four-criteria validator."""
    from services.ai.feedback_generator import FeedbackResponse

    feedback = build_stub(FeedbackResponse)
    criteria = {c.criterion for c in feedback.criteria}
    assert {"argument", "structure", "evidence", "clarity"} <= criteria
    assert 1 <= feedback.overall_score <= 10


def test_call_ai_short_circuits_to_stub_when_enabled(monkeypatch):
    from config import settings
    from services.ai import base_ai_service
    from services.ai.question_generator import QuestionsResponse

    monkeypatch.setattr(settings, "AI_STUB_MODE", True)

    result = base_ai_service.call_ai(
        system_prompt="ignored",
        user_prompt="ignored",
        response_schema=QuestionsResponse,
        max_tokens_key="questions",
    )
    assert isinstance(result, QuestionsResponse)


def test_call_ai_does_not_stub_when_disabled(monkeypatch):
    """With the flag off, call_ai builds the real client (which then errors on a
    bogus key) — proving the stub branch is gated, not always taken."""
    from config import settings
    from services.ai import base_ai_service
    from services.ai.question_generator import QuestionsResponse

    monkeypatch.setattr(settings, "AI_STUB_MODE", False)

    with pytest.raises(Exception):
        base_ai_service.call_ai(
            system_prompt="ignored",
            user_prompt="ignored",
            response_schema=QuestionsResponse,
            max_tokens_key="questions",
        )

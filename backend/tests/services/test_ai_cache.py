"""Tests for the generic AI-output cache (WS8, X-S4)."""

from unittest.mock import patch
from uuid import uuid4

from services.ai.cache import (
    cache_get,
    cache_set,
    get_cached_questions,
    make_cache_key,
    make_content_key,
    set_cached_questions,
)
from services.ai.notes_generator import NoteSection, StudyNotesResponse, generate_notes


def test_make_content_key_deterministic_and_param_sensitive():
    k1 = make_content_key("notes", "abc")
    k2 = make_content_key("notes", "abc")
    assert k1 == k2
    assert k1.startswith("notes:")
    # Params change the key.
    assert make_content_key("notes", "abc", x=1) != make_content_key(
        "notes", "abc", x=2
    )
    # Different content changes the key.
    assert make_content_key("notes", "abc") != make_content_key("notes", "abd")


def test_cache_roundtrip():
    key = make_content_key("unittest", str(uuid4()))
    assert cache_get(key) is None
    cache_set(key, {"a": 1, "b": [2, 3]})
    assert cache_get(key) == {"a": 1, "b": [2, 3]}


def test_make_cache_key_is_order_independent_and_chunk_aware():
    # Question-type order must not change the key.
    assert make_cache_key(1, 5, "medium", ["mc", "short"]) == make_cache_key(
        1, 5, "medium", ["short", "mc"]
    )
    # A chunk id namespaces the key so per-chunk generation never collides.
    base = make_cache_key(1, 5, "medium", ["mc"])
    chunked = make_cache_key(1, 5, "medium", ["mc"], chunk_id=7)
    assert base != chunked
    assert chunked.endswith(":chunk7")


def test_question_cache_roundtrip():
    key = make_cache_key(99, 3, "hard", ["short"], chunk_id=42)
    assert get_cached_questions(key) is None
    questions = [{"q": "What is X?", "a": "X"}, {"q": "Y?", "a": "Y"}]
    set_cached_questions(key, questions)
    assert get_cached_questions(key) == questions


def test_generate_notes_uses_cache():
    content = "unique lecture content " + str(uuid4())
    mock_result = StudyNotesResponse(
        sections=[NoteSection(heading="H", summary="S", key_terms=["t"])],
        key_concepts=["c"],
    )
    with patch(
        "services.ai.notes_generator.call_ai", return_value=mock_result
    ) as mock_ai:
        r1 = generate_notes(content)
        r2 = generate_notes(content)  # should hit the cache, not call AI again

    assert mock_ai.call_count == 1
    assert r1.sections[0].heading == "H"
    assert r2.sections[0].heading == "H"
    assert r2.key_concepts == ["c"]

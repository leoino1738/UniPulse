"""Tests for the generic AI-output cache (WS8, X-S4)."""

from unittest.mock import patch
from uuid import uuid4

from services.ai.cache import cache_get, cache_set, make_content_key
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

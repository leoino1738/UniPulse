from unittest.mock import patch

import pytest
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.pool import StaticPool

from models.content import Topic, Transcript, TranscriptSegment
from services.content_pipeline.topic_extractor import (
    TopicResult,
    TopicsResponse,
    extract_topics,
)


@pytest.fixture(name="db_session")
def db_session_fixture():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


def _make_transcript(db: Session, num_segments: int, text_per_segment: str):
    transcript = Transcript(material_id=1, content="full", language="en")
    db.add(transcript)
    db.commit()
    db.refresh(transcript)
    for i in range(num_segments):
        db.add(
            TranscriptSegment(
                transcript_id=transcript.id,
                index=i,
                start_time=float(i * 10),
                end_time=float(i * 10 + 10),
                text=text_per_segment,
            )
        )
    db.commit()
    return transcript


@patch("services.content_pipeline.topic_extractor.call_ai")
def test_long_transcript_windows_and_merges(mock_call_ai, db_session: Session):
    """A long transcript spans multiple windows; topics from each window are
    merged chronologically with duplicate titles collapsed."""
    # Each segment line is ~210 chars -> 40 segments forces several windows.
    transcript = _make_transcript(
        db_session, num_segments=40, text_per_segment="x" * 200
    )

    # Return distinct topics per window, with one duplicate title to merge.
    responses = [
        TopicsResponse(
            topics=[
                TopicResult(title="Intro", start_time=0.0, end_time=50.0, summary="a"),
                TopicResult(
                    title="Shared", start_time=40.0, end_time=90.0, summary="b"
                ),
            ]
        ),
        TopicsResponse(
            topics=[
                TopicResult(
                    title="Shared", start_time=95.0, end_time=140.0, summary="b2"
                ),
                TopicResult(
                    title="Conclusion",
                    start_time=300.0,
                    end_time=399.0,
                    summary="c",
                ),
            ]
        ),
    ]
    # Cycle through responses so it works regardless of exact window count (>=2).
    mock_call_ai.side_effect = lambda *a, **k: responses[
        min(mock_call_ai.call_count - 1, len(responses) - 1)
    ]

    topics = extract_topics(material_id=1, transcript=transcript, db=db_session)

    assert mock_call_ai.call_count >= 2  # multiple windows

    titles = [t.title for t in topics]
    # Duplicate "Shared" title collapsed to a single entry.
    assert titles.count("Shared") == 1
    assert "Intro" in titles
    assert "Conclusion" in titles

    # Chronological order by start_time.
    starts = [t.start_time for t in topics]
    assert starts == sorted(starts)

    # Persisted to DB.
    saved = db_session.query(Topic).filter(Topic.material_id == 1).all()
    assert len(saved) == len(topics)


@patch("services.content_pipeline.topic_extractor.call_ai")
def test_short_transcript_single_window(mock_call_ai, db_session: Session):
    """A short transcript uses a single AI call (one window)."""
    transcript = _make_transcript(db_session, num_segments=2, text_per_segment="hi")

    mock_call_ai.return_value = TopicsResponse(
        topics=[TopicResult(title="Only", start_time=0.0, end_time=20.0, summary="s")]
    )

    topics = extract_topics(material_id=1, transcript=transcript, db=db_session)

    assert mock_call_ai.call_count == 1
    assert [t.title for t in topics] == ["Only"]


@patch(
    "services.content_pipeline.topic_extractor.call_ai",
    side_effect=RuntimeError("boom"),
)
def test_extraction_failure_returns_empty(mock_call_ai, db_session: Session):
    """AI failure is swallowed and returns an empty list."""
    transcript = _make_transcript(db_session, num_segments=2, text_per_segment="hi")

    topics = extract_topics(material_id=1, transcript=transcript, db=db_session)

    assert topics == []

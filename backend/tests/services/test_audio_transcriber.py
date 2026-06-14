from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from sqlmodel import Session, SQLModel, create_engine, select
from sqlmodel.pool import StaticPool

from models.content import TranscriptSegment
from services.content_pipeline import audio_transcriber
from services.content_pipeline.audio_chunker import AudioChunk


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


def _fake_response(segments, language="en"):
    """Mimic a Whisper verbose_json response object."""
    return SimpleNamespace(
        language=language,
        segments=[SimpleNamespace(**s) for s in segments],
    )


@patch("services.content_pipeline.audio_transcriber.split_audio")
@patch("services.content_pipeline.audio_transcriber.OpenAI")
def test_two_chunks_are_stitched_with_cumulative_offsets(
    mock_openai_cls, mock_split, db_session: Session
):
    """Second chunk's timestamps are offset by the first chunk's duration and
    the global segment index increases monotonically across chunks."""
    material_id = 7

    # Two chunks: the second starts 600s into the original audio.
    mock_split.return_value = [
        AudioChunk(data=b"chunk0", start_offset=0.0, suffix=".mp3"),
        AudioChunk(data=b"chunk1", start_offset=600.0, suffix=".mp3"),
    ]

    # Each chunk's Whisper response uses chunk-LOCAL timestamps starting at 0.
    chunk0 = _fake_response(
        [
            {"start": 0.0, "end": 5.0, "text": " hello"},
            {"start": 5.0, "end": 10.0, "text": " world"},
        ]
    )
    chunk1 = _fake_response(
        [
            {"start": 0.0, "end": 4.0, "text": " second"},
            {"start": 4.0, "end": 8.0, "text": " chunk"},
        ]
    )

    mock_client = MagicMock()
    mock_client.audio.transcriptions.create.side_effect = [chunk0, chunk1]
    mock_openai_cls.return_value = mock_client

    fake_storage = MagicMock()
    fake_storage.download_file.return_value = b"x" * (30 * 1024 * 1024)
    fake_settings = SimpleNamespace(
        SPACES_ENDPOINT="https://spaces.example.com",
        SPACES_BUCKET="bucket",
    )

    with patch(
        "services.storage_service.StorageService",
        return_value=fake_storage,
    ), patch("config.settings", fake_settings):
        transcript = audio_transcriber.transcribe(
            file_url="https://spaces.example.com/bucket/materials/7/lecture.mp3",
            material_id=material_id,
            db=db_session,
        )

    assert transcript.id is not None
    assert transcript.language == "en"
    assert transcript.content == "hello world second chunk"

    segments = db_session.exec(
        select(TranscriptSegment)
        .where(TranscriptSegment.transcript_id == transcript.id)
        .order_by(TranscriptSegment.index)
    ).all()

    # Four segments total across both chunks, globally indexed 0..3.
    assert [s.index for s in segments] == [0, 1, 2, 3]

    # First chunk keeps its local timestamps (offset 0).
    assert segments[0].start_time == 0.0
    assert segments[0].end_time == 5.0
    assert segments[1].start_time == 5.0

    # Second chunk is shifted by the first chunk's 600s offset.
    assert segments[2].start_time == 600.0
    assert segments[2].end_time == 604.0
    assert segments[3].start_time == 604.0
    assert segments[3].end_time == 608.0

    # Timestamps are globally monotonic across the chunk boundary.
    starts = [s.start_time for s in segments]
    assert starts == sorted(starts)

    # Two chunks => two Whisper calls.
    assert mock_client.audio.transcriptions.create.call_count == 2


@patch("services.content_pipeline.audio_transcriber.split_audio")
@patch("services.content_pipeline.audio_transcriber.OpenAI")
def test_existing_transcript_skips_whisper(
    mock_openai_cls, mock_split, db_session: Session
):
    """A material with an existing transcript is returned without calling Whisper."""
    from models.content import Transcript

    existing = Transcript(material_id=42, content="already done", language="en")
    db_session.add(existing)
    db_session.commit()
    db_session.refresh(existing)

    result = audio_transcriber.transcribe(
        file_url="https://spaces.example.com/bucket/materials/42/x.mp3",
        material_id=42,
        db=db_session,
    )

    assert result.id == existing.id
    mock_split.assert_not_called()
    mock_openai_cls.assert_not_called()

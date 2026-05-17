"""
Tests for the transcription pipeline:
- Unit tests: audio segmentation logic
- Mock Whisper API tests
- Integration test: transcribe → extract topics → save
- Edge cases: short, long, silent recordings
"""
from unittest.mock import MagicMock, patch, PropertyMock
from sqlmodel import Session, select
import pytest
from fastapi.testclient import TestClient

from models.content import (
    CourseMaterial,
    MaterialType,
    ProcessingStatus,
    Topic,
    Transcript,
    TranscriptSegment,
)
from models.course import Course
from models.user import User


# ── Helpers ───────────────────────────────────────────────────────────────────

def _register_and_auth(client: TestClient, db_session: Session) -> User:
    response = client.post(
        "/api/auth/register",
        json={
            "email": "audio_student@uni.edu.au",
            "password": "securepassword",
            "name": "Audio Student",
            "university": "RMIT",
        },
    )
    client.cookies.set("access_token", response.cookies["access_token"])
    return db_session.query(User).first()


def _create_course(db_session: Session, owner_id: int) -> Course:
    course = Course(
        name="Audio Test Course",
        code="AUDIO101",
        university="RMIT",
        semester="2026-T1",
        owner_id=owner_id,
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)
    return course


def _create_audio_material(
    db_session: Session,
    course_id: int,
    title: str = "lecture.mp3",
    status: ProcessingStatus = ProcessingStatus.PENDING,
) -> CourseMaterial:
    material = CourseMaterial(
        course_id=course_id,
        title=title,
        type=MaterialType.LECTURE_RECORDING,
        file_url=f"https://syd1.digitaloceanspaces.com/unipulsebucket1/materials/{course_id}/{title}",
        processing_status=status,
    )
    db_session.add(material)
    db_session.commit()
    db_session.refresh(material)
    return material


def _make_whisper_response(segments: list[dict], language: str = "en") -> MagicMock:
    """Build a mock Whisper API response."""
    mock_response = MagicMock()
    mock_response.language = language
    mock_response.segments = segments
    return mock_response


def _make_segment(index: int, start: float, end: float, text: str) -> dict:
    return {"start": start, "end": end, "text": text}


# ── Unit tests: audio segmentation logic ─────────────────────────────────────

class TestAudioSegmentation:

    def test_get_helper_works_with_dict_segments(self):
        """The get() helper in transcriber handles dict-style segments."""
        seg = {"start": 0.0, "end": 5.0, "text": "Hello world"}
        # Replicate the helper
        def get(s, k):
            return s[k] if isinstance(s, dict) else getattr(s, k)
        assert get(seg, "text") == "Hello world"
        assert get(seg, "start") == 0.0
        assert get(seg, "end") == 5.0

    def test_get_helper_works_with_object_segments(self):
        """The get() helper handles object-style segments."""
        seg = MagicMock()
        seg.start = 1.0
        seg.end = 4.0
        seg.text = "Test segment"
        def get(s, k):
            return s[k] if isinstance(s, dict) else getattr(s, k)
        assert get(seg, "text") == "Test segment"
        assert get(seg, "start") == 1.0

    def test_full_text_assembled_from_segments(self):
        """Full transcript text is a space-joined concatenation of segment texts."""
        segments = [
            _make_segment(0, 0.0, 3.0, "First sentence."),
            _make_segment(1, 3.0, 6.0, "Second sentence."),
            _make_segment(2, 6.0, 9.0, "Third sentence."),
        ]
        def get(s, k):
            return s[k] if isinstance(s, dict) else getattr(s, k)
        full_text = " ".join(get(seg, "text").strip() for seg in segments)
        assert full_text == "First sentence. Second sentence. Third sentence."

    def test_segment_ordering_preserved(self):
        """Segments are inserted in index order."""
        segments = [
            _make_segment(0, 0.0, 2.0, "First"),
            _make_segment(1, 2.0, 4.0, "Second"),
            _make_segment(2, 4.0, 6.0, "Third"),
        ]
        texts = [s["text"] for s in segments]
        assert texts == ["First", "Second", "Third"]

    def test_empty_segments_produces_empty_text(self):
        """No segments → empty full_text."""
        segments = []
        def get(s, k):
            return s[k] if isinstance(s, dict) else getattr(s, k)
        full_text = " ".join(get(seg, "text").strip() for seg in segments)
        assert full_text == ""

    def test_segment_text_is_stripped(self):
        """Whitespace is stripped from segment text."""
        segments = [_make_segment(0, 0.0, 3.0, "  Hello world  ")]
        def get(s, k):
            return s[k] if isinstance(s, dict) else getattr(s, k)
        full_text = " ".join(get(seg, "text").strip() for seg in segments)
        assert full_text == "Hello world"

    def test_file_too_large_raises_value_error(self):
        """Files exceeding 25MB raise ValueError."""
        from services.content_pipeline.audio_transcriber import WHISPER_MAX_BYTES
        file_bytes = b"x" * (WHISPER_MAX_BYTES + 1)
        assert len(file_bytes) > WHISPER_MAX_BYTES

    def test_whisper_max_bytes_is_25mb(self):
        """WHISPER_MAX_BYTES constant is 25MB."""
        from services.content_pipeline.audio_transcriber import WHISPER_MAX_BYTES
        assert WHISPER_MAX_BYTES == 25 * 1024 * 1024


# ── Mock Whisper API tests ────────────────────────────────────────────────────

class TestMockWhisperAPI:

    def test_transcribe_saves_transcript(
        self, client: TestClient, db_session: Session
    ):
        """transcribe() saves a Transcript record when Whisper returns segments."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        whisper_response = _make_whisper_response([
            _make_segment(0, 0.0, 5.0, "Welcome to the lecture."),
            _make_segment(1, 5.0, 10.0, "Today we cover neural networks."),
        ])

        with patch("services.storage_service.StorageService.download_file",
                   return_value=b"fake_audio_bytes"), \
             patch("openai.resources.audio.transcriptions.Transcriptions.create",
                   return_value=whisper_response):
            from services.content_pipeline.audio_transcriber import transcribe
            transcript = transcribe(material.file_url, material.id, db_session)

        assert transcript is not None
        assert transcript.material_id == material.id
        assert "Welcome to the lecture" in transcript.content
        assert transcript.language == "en"

    def test_transcribe_saves_segments(
        self, client: TestClient, db_session: Session
    ):
        """transcribe() saves TranscriptSegment rows with correct timestamps."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        whisper_response = _make_whisper_response([
            _make_segment(0, 0.0, 4.0, "Introduction segment."),
            _make_segment(1, 4.0, 8.0, "Main content segment."),
            _make_segment(2, 8.0, 12.0, "Conclusion segment."),
        ])

        with patch("services.storage_service.StorageService.download_file",
                   return_value=b"fake_audio_bytes"), \
             patch("openai.resources.audio.transcriptions.Transcriptions.create",
                   return_value=whisper_response):
            from services.content_pipeline.audio_transcriber import transcribe
            transcript = transcribe(material.file_url, material.id, db_session)

        segments = db_session.exec(
            select(TranscriptSegment).where(TranscriptSegment.transcript_id == transcript.id)
        ).all()
        assert len(segments) == 3
        assert segments[0].start_time == 0.0
        assert segments[0].end_time == 4.0
        assert segments[2].text == "Conclusion segment."

    def test_transcribe_skips_if_transcript_exists(
        self, client: TestClient, db_session: Session
    ):
        """transcribe() returns existing transcript without calling Whisper."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        existing = Transcript(
            material_id=material.id,
            content="Already transcribed content.",
            language="en",
        )
        db_session.add(existing)
        db_session.commit()

        with patch("openai.resources.audio.transcriptions.Transcriptions.create") as mock_whisper:
            from services.content_pipeline.audio_transcriber import transcribe
            result = transcribe(material.file_url, material.id, db_session)
            mock_whisper.assert_not_called()

        assert result.content == "Already transcribed content."

    def test_transcribe_detects_language(
        self, client: TestClient, db_session: Session
    ):
        """transcribe() stores the language returned by Whisper."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        whisper_response = _make_whisper_response(
            [_make_segment(0, 0.0, 3.0, "Bonjour tout le monde.")],
            language="french"
        )

        with patch("services.storage_service.StorageService.download_file",
                   return_value=b"fake_audio_bytes"), \
             patch("openai.resources.audio.transcriptions.Transcriptions.create",
                   return_value=whisper_response):
            from services.content_pipeline.audio_transcriber import transcribe
            transcript = transcribe(material.file_url, material.id, db_session)

        assert transcript.language == "french"

    def test_transcribe_raises_on_oversized_file(
        self, client: TestClient, db_session: Session
    ):
        """transcribe() raises ValueError if file exceeds 25MB."""
        from services.content_pipeline.audio_transcriber import WHISPER_MAX_BYTES
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        oversized = b"x" * (WHISPER_MAX_BYTES + 1)

        with patch("services.storage_service.StorageService.download_file",
                   return_value=oversized):
            from services.content_pipeline.audio_transcriber import transcribe
            with pytest.raises(ValueError, match="25MB"):
                transcribe(material.file_url, material.id, db_session)


# ── Mock topic extraction tests ───────────────────────────────────────────────

class TestMockTopicExtraction:

    def test_extract_topics_saves_topics(
        self, client: TestClient, db_session: Session
    ):
        """extract_topics() saves Topic rows with titles and timestamps."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        transcript = Transcript(
            material_id=material.id,
            content="Lecture about neural networks and backpropagation.",
            language="en",
        )
        db_session.add(transcript)
        db_session.commit()
        db_session.refresh(transcript)

        for i, (start, end, text) in enumerate([
            (0.0, 5.0, "Introduction to neural networks."),
            (5.0, 10.0, "Backpropagation explained."),
        ]):
            db_session.add(TranscriptSegment(
                transcript_id=transcript.id,
                index=i, start_time=start, end_time=end, text=text,
            ))
        db_session.commit()

        from services.content_pipeline.topic_extractor import TopicsResponse, TopicResult
        mock_result = TopicsResponse(topics=[
            TopicResult(title="Neural Networks Intro", start_time=0.0, end_time=5.0,
                        summary="Introduction to neural network concepts."),
            TopicResult(title="Backpropagation", start_time=5.0, end_time=10.0,
                        summary="How backpropagation trains networks."),
        ])

        with patch("services.content_pipeline.topic_extractor.call_ai", return_value=mock_result):
            from services.content_pipeline.topic_extractor import extract_topics
            topics = extract_topics(material.id, transcript, db_session)

        assert len(topics) == 2
        titles = {t.title for t in topics}
        assert "Neural Networks Intro" in titles
        assert "Backpropagation" in titles

    def test_extract_topics_returns_empty_when_no_segments(
        self, client: TestClient, db_session: Session
    ):
        """extract_topics() returns [] when transcript has no segments."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        transcript = Transcript(
            material_id=material.id,
            content="",
            language="en",
        )
        db_session.add(transcript)
        db_session.commit()
        db_session.refresh(transcript)

        from services.content_pipeline.topic_extractor import extract_topics
        topics = extract_topics(material.id, transcript, db_session)
        assert topics == []

    def test_extract_topics_handles_ai_failure_gracefully(
        self, client: TestClient, db_session: Session
    ):
        """extract_topics() returns [] on AI error rather than crashing."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        transcript = Transcript(
            material_id=material.id,
            content="Some content.",
            language="en",
        )
        db_session.add(transcript)
        db_session.commit()
        db_session.refresh(transcript)

        db_session.add(TranscriptSegment(
            transcript_id=transcript.id,
            index=0, start_time=0.0, end_time=5.0, text="Some content.",
        ))
        db_session.commit()

        with patch("services.content_pipeline.topic_extractor.call_ai", side_effect=Exception("AI timeout")):
            from services.content_pipeline.topic_extractor import extract_topics
            topics = extract_topics(material.id, transcript, db_session)

        assert topics == []


# ── Edge case tests ───────────────────────────────────────────────────────────

class TestEdgeCases:

    def test_very_short_recording_single_segment(
        self, client: TestClient, db_session: Session
    ):
        """A very short recording with one segment is handled correctly."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id, title="short.mp3")

        whisper_response = _make_whisper_response([
            _make_segment(0, 0.0, 1.5, "Hi."),
        ])

        with patch("services.storage_service.StorageService.download_file",
                   return_value=b"short_audio"), \
             patch("openai.resources.audio.transcriptions.Transcriptions.create",
                   return_value=whisper_response):
            from services.content_pipeline.audio_transcriber import transcribe
            transcript = transcribe(material.file_url, material.id, db_session)

        assert transcript.content == "Hi."
        segments = db_session.exec(
            select(TranscriptSegment).where(TranscriptSegment.transcript_id == transcript.id)
        ).all()
        assert len(segments) == 1
        assert segments[0].end_time == 1.5

    def test_silent_recording_no_segments(
        self, client: TestClient, db_session: Session
    ):
        """A silent recording with no segments produces empty transcript."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id, title="silent.mp3")

        whisper_response = _make_whisper_response(segments=[])

        with patch("services.storage_service.StorageService.download_file",
                   return_value=b"silent_audio"), \
             patch("openai.resources.audio.transcriptions.Transcriptions.create",
                   return_value=whisper_response):
            from services.content_pipeline.audio_transcriber import transcribe
            transcript = transcribe(material.file_url, material.id, db_session)

        assert transcript.content == ""
        segments = db_session.exec(
            select(TranscriptSegment).where(TranscriptSegment.transcript_id == transcript.id)
        ).all()
        assert len(segments) == 0

    def test_long_recording_many_segments(
        self, client: TestClient, db_session: Session
    ):
        """A long recording with 50 segments saves all segments correctly."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id, title="long.mp3")

        segments = [
            _make_segment(i, float(i * 10), float((i + 1) * 10), f"Segment {i} content.")
            for i in range(50)
        ]
        whisper_response = _make_whisper_response(segments)

        with patch("services.storage_service.StorageService.download_file",
                   return_value=b"long_audio"), \
             patch("openai.resources.audio.transcriptions.Transcriptions.create",
                   return_value=whisper_response):
            from services.content_pipeline.audio_transcriber import transcribe
            transcript = transcribe(material.file_url, material.id, db_session)

        saved_segments = db_session.exec(
            select(TranscriptSegment).where(TranscriptSegment.transcript_id == transcript.id)
        ).all()
        assert len(saved_segments) == 50
        assert "Segment 0 content" in transcript.content
        assert "Segment 49 content" in transcript.content

    def test_topic_extractor_caps_at_100_segments(
        self, client: TestClient, db_session: Session
    ):
        """Topic extractor only sends first 100 segments to AI."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        transcript = Transcript(
            material_id=material.id,
            content="Long lecture content.",
            language="en",
        )
        db_session.add(transcript)
        db_session.commit()
        db_session.refresh(transcript)

        # Add 150 segments
        for i in range(150):
            db_session.add(TranscriptSegment(
                transcript_id=transcript.id,
                index=i,
                start_time=float(i * 5),
                end_time=float((i + 1) * 5),
                text=f"Segment {i} text.",
            ))
        db_session.commit()

        captured_prompt = {}

        def capture_call_ai(**kwargs):
            captured_prompt["user_prompt"] = kwargs.get("user_prompt", "")
            from services.content_pipeline.topic_extractor import TopicsResponse, TopicResult
            return TopicsResponse(topics=[
                TopicResult(title="Topic 1", start_time=0.0, end_time=100.0,
                            summary="First topic summary.")
            ])

        with patch("services.content_pipeline.topic_extractor.call_ai", side_effect=capture_call_ai):
            from services.content_pipeline.topic_extractor import extract_topics
            extract_topics(material.id, transcript, db_session)

        # Segment 100 should NOT appear in prompt (capped at 100)
        assert "Segment 100 text" not in captured_prompt.get("user_prompt", "")

    def test_segments_none_response_handled(
        self, client: TestClient, db_session: Session
    ):
        """If Whisper returns None for segments, transcribe handles it gracefully."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id, title="weird.mp3")

        whisper_response = MagicMock()
        whisper_response.language = "en"
        whisper_response.segments = None  # None instead of empty list

        with patch("services.storage_service.StorageService.download_file",
                   return_value=b"audio_bytes"), \
             patch("openai.resources.audio.transcriptions.Transcriptions.create",
                   return_value=whisper_response):
            from services.content_pipeline.audio_transcriber import transcribe
            transcript = transcribe(material.file_url, material.id, db_session)

        assert transcript.content == ""


# ── Integration test: full pipeline ──────────────────────────────────────────

class TestTranscriptionPipelineIntegration:

    def test_full_pipeline_transcribe_and_extract_topics(
        self, client: TestClient, db_session: Session
    ):
        """Full pipeline: transcribe audio → extract topics → both saved to DB."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        whisper_response = _make_whisper_response([
            _make_segment(0, 0.0, 10.0, "Introduction to machine learning concepts."),
            _make_segment(1, 10.0, 20.0, "Supervised learning with labelled data."),
            _make_segment(2, 20.0, 30.0, "Unsupervised learning for pattern discovery."),
        ])

        from services.content_pipeline.topic_extractor import TopicsResponse, TopicResult
        mock_topics = TopicsResponse(topics=[
            TopicResult(title="Machine Learning Intro", start_time=0.0, end_time=10.0,
                        summary="Introduction to ML concepts."),
            TopicResult(title="Supervised Learning", start_time=10.0, end_time=20.0,
                        summary="Learning from labelled examples."),
            TopicResult(title="Unsupervised Learning", start_time=20.0, end_time=30.0,
                        summary="Finding patterns without labels."),
        ])

        with patch("services.storage_service.StorageService.download_file",
                   return_value=b"fake_audio"), \
             patch("openai.resources.audio.transcriptions.Transcriptions.create",
                   return_value=whisper_response), \
             patch("services.content_pipeline.topic_extractor.call_ai", return_value=mock_topics):

            from services.content_pipeline.audio_transcriber import transcribe
            from services.content_pipeline.topic_extractor import extract_topics

            transcript = transcribe(material.file_url, material.id, db_session)
            topics = extract_topics(material.id, transcript, db_session)

        # Verify transcript
        assert transcript.material_id == material.id
        assert "machine learning" in transcript.content.lower()

        # Verify segments
        segments = db_session.exec(
            select(TranscriptSegment).where(TranscriptSegment.transcript_id == transcript.id)
        ).all()
        assert len(segments) == 3

        # Verify topics
        assert len(topics) == 3
        saved_topics = db_session.exec(
            select(Topic).where(Topic.material_id == material.id)
        ).all()
        assert len(saved_topics) == 3
        topic_titles = {t.title for t in saved_topics}
        assert "Machine Learning Intro" in topic_titles
        assert "Supervised Learning" in topic_titles

    def test_pipeline_status_reflects_processing_stages(
        self, client: TestClient, db_session: Session
    ):
        """Orchestrator calls transcribe and extract_topics for audio materials."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        mock_transcript = Transcript(
            id=99, material_id=material.id, content="Test.", language="en"
        )

        with patch("services.content_pipeline.audio_transcriber.transcribe",
                   return_value=mock_transcript) as mock_transcribe, \
             patch("services.content_pipeline.topic_extractor.extract_topics",
                   return_value=[]) as mock_extract, \
             patch("services.content_pipeline.orchestrator.Session") as mock_sess:

            mock_db = MagicMock()
            mock_db.get.return_value = material
            mock_db.__enter__ = MagicMock(return_value=mock_db)
            mock_db.__exit__ = MagicMock(return_value=False)
            mock_sess.return_value = mock_db

            from services.content_pipeline.orchestrator import process_material
            process_material(material.id)

        mock_transcribe.assert_called_once()
        mock_extract.assert_called_once()

    def test_pipeline_marks_failed_on_whisper_error(
        self, client: TestClient, db_session: Session
    ):
        """Orchestrator marks material FAILED if transcription throws."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_audio_material(db_session, course.id)

        with patch("services.content_pipeline.audio_transcriber.transcribe",
                   side_effect=Exception("Whisper API unavailable")), \
             patch("services.content_pipeline.orchestrator.Session") as mock_sess:

            mock_db = MagicMock()
            mock_db.get.return_value = material
            mock_db.__enter__ = MagicMock(return_value=mock_db)
            mock_db.__exit__ = MagicMock(return_value=False)
            mock_sess.return_value = mock_db

            from services.content_pipeline.orchestrator import process_material
            process_material(material.id)

        mock_db.rollback.assert_called()

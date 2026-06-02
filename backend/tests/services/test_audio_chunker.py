from unittest.mock import MagicMock, patch

from services.content_pipeline.audio_chunker import (
    AudioChunk,
    split_audio,
)


def test_small_input_single_chunk_offset_zero():
    """Input under max_bytes returns a single chunk at offset 0 without decoding."""
    data = b"x" * 100
    chunks = split_audio(data, ".mp3", max_bytes=1000)

    assert len(chunks) == 1
    assert chunks[0].start_offset == 0.0
    assert chunks[0].data == data
    assert chunks[0].suffix == ".mp3"


def _make_fake_segment(duration_ms: int, bytes_per_ms: float = 1.0):
    """Build a fake AudioSegment whose export size scales with its duration.

    Realistic sizing matters: the chunker halves a window until each piece's
    export fits under ``max_bytes``. With a constant export size the recursion
    would never converge, so the fake must shrink as the slice shrinks.
    """
    seg = MagicMock()
    seg.__len__.return_value = duration_ms

    def _slice(key):
        start = key.start or 0
        stop = key.stop if key.stop is not None else duration_ms
        return _make_fake_segment(max(0, stop - start), bytes_per_ms)

    seg.__getitem__.side_effect = _slice

    def _export(buf, format):
        buf.write(b"a" * max(1, int(duration_ms * bytes_per_ms)))

    seg.export.side_effect = _export
    return seg


@patch("services.content_pipeline.audio_chunker.AudioSegment")
def test_large_input_multiple_chunks_increasing_offsets(mock_audiosegment):
    """A >max_bytes input is split into multiple non-overlapping chunks."""
    # 25 minutes of audio; each 10-min window exports well under max_bytes.
    total_ms = 25 * 60 * 1000
    fake = _make_fake_segment(total_ms, bytes_per_ms=1.0)
    mock_audiosegment.from_file.return_value = fake

    big_input = b"y" * (30 * 1024 * 1024)  # forces the split path
    chunks = split_audio(
        big_input, ".mp3", max_bytes=25 * 1024 * 1024, window_seconds=10 * 60
    )

    # 25 min / 10 min windows => 3 chunks
    assert len(chunks) == 3
    assert all(isinstance(c, AudioChunk) for c in chunks)

    offsets = [c.start_offset for c in chunks]
    assert offsets == sorted(offsets)
    assert offsets[0] == 0.0
    # Strictly increasing, non-overlapping at 10-min (600s) boundaries.
    assert offsets[1] == 600.0
    assert offsets[2] == 1200.0


@patch("services.content_pipeline.audio_chunker.AudioSegment")
def test_oversized_window_is_halved(mock_audiosegment):
    """A window whose export still exceeds max_bytes is recursively halved."""
    # A single short window (1200ms) that exports 1200 bytes; with max_bytes=150
    # it must halve a few times (1200 -> 600 -> 300 -> 150) until each piece fits.
    total_ms = 1200
    fake = _make_fake_segment(total_ms, bytes_per_ms=1.0)
    mock_audiosegment.from_file.return_value = fake

    big_input = b"z" * (30 * 1024 * 1024)
    chunks = split_audio(big_input, ".mp3", max_bytes=150, window_seconds=10 * 60)

    assert len(chunks) > 1
    offsets = [c.start_offset for c in chunks]
    assert offsets == sorted(offsets)
    assert len(set(offsets)) == len(offsets)  # no overlapping offsets

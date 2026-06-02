import io
import logging
from dataclasses import dataclass

from pydub import AudioSegment

logger = logging.getLogger(__name__)

WHISPER_MAX_BYTES = 25 * 1024 * 1024  # 25MB Whisper API limit

# Target window length when splitting. ~10 minutes keeps each chunk well under
# 25MB for typical lecture bitrates while limiting the number of Whisper calls.
DEFAULT_WINDOW_SECONDS = 10 * 60


@dataclass
class AudioChunk:
    """A single transcribable slice of a larger audio file."""

    data: bytes  # exported audio bytes for this chunk
    start_offset: float  # cumulative position in the original audio, seconds
    suffix: str  # file suffix / export format hint, e.g. ".mp3"


def _export_format(suffix: str) -> str:
    """Map a file suffix to a pydub/ffmpeg export format string."""
    fmt = suffix.lower().lstrip(".")
    if fmt in ("m4a", "mp4", "aac"):
        return "mp4"
    if not fmt:
        return "mp3"
    return fmt


def split_audio(
    file_bytes: bytes,
    suffix: str,
    max_bytes: int = WHISPER_MAX_BYTES,
    window_seconds: int = DEFAULT_WINDOW_SECONDS,
) -> list[AudioChunk]:
    """Split audio into time-ordered chunks each safely under ``max_bytes``.

    If the input is already under ``max_bytes`` it is returned as a single
    chunk at offset 0.0 so callers have one code path. Otherwise the audio is
    decoded and split into fixed time windows; any window that still exceeds
    ``max_bytes`` is recursively halved until it fits.
    """
    if not suffix:
        suffix = ".mp3"

    if len(file_bytes) <= max_bytes:
        return [AudioChunk(data=file_bytes, start_offset=0.0, suffix=suffix)]

    fmt = _export_format(suffix)
    audio = AudioSegment.from_file(io.BytesIO(file_bytes), format=fmt)
    total_ms = len(audio)

    logger.info(
        f"Splitting audio: {len(file_bytes)} bytes, {total_ms / 1000:.1f}s "
        f"into ~{window_seconds}s windows"
    )

    chunks: list[AudioChunk] = []
    window_ms = window_seconds * 1000
    start_ms = 0
    while start_ms < total_ms:
        end_ms = min(start_ms + window_ms, total_ms)
        segment = audio[start_ms:end_ms]
        chunks.extend(
            _export_within_limit(segment, start_ms / 1000.0, suffix, fmt, max_bytes)
        )
        start_ms = end_ms

    logger.info(f"Audio split into {len(chunks)} chunk(s)")
    return chunks


def _export_within_limit(
    segment: "AudioSegment",
    start_offset: float,
    suffix: str,
    fmt: str,
    max_bytes: int,
) -> list[AudioChunk]:
    """Export ``segment``, halving it recursively until each piece fits."""
    buf = io.BytesIO()
    segment.export(buf, format=fmt)
    data = buf.getvalue()

    if len(data) <= max_bytes or len(segment) <= 1:
        return [AudioChunk(data=data, start_offset=start_offset, suffix=suffix)]

    mid = len(segment) // 2
    first = _export_within_limit(segment[:mid], start_offset, suffix, fmt, max_bytes)
    second = _export_within_limit(
        segment[mid:], start_offset + mid / 1000.0, suffix, fmt, max_bytes
    )
    return first + second

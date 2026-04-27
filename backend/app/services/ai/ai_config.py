from config import settings

# ── Model selection ───────────────────────────────────────────────────────────
# Use FAST for high-volume, low-complexity tasks (summaries, simple questions)
# Use STANDARD for quality-sensitive tasks (essay feedback, complex questions)

MODELS = {
    "fast":          "gpt-4o-mini",
    "standard":      "gpt-4o",
    "transcription": "whisper-1",
}

# ── Timeouts and retries ──────────────────────────────────────────────────────

TIMEOUT_SECONDS = 60       # max wait per request
MAX_RETRIES     = 3        # retry on transient errors
RETRY_DELAY     = 2        # seconds between retries

# ── Token limits ─────────────────────────────────────────────────────────────

MAX_TOKENS = {
    "summary":           500,
    "questions":        1000,
    "feedback":         1500,
    "exam":             2000,
}



def get_client():
    """Return a configured OpenAI client. Import here to avoid circular imports."""
    from openai import OpenAI
    return OpenAI(
        api_key=settings.OPENAI_API_KEY,
        timeout=TIMEOUT_SECONDS,
        max_retries=MAX_RETRIES,
    )
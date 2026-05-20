from config import settings

MODELS = {
    "fast":          "gpt-4o-mini",
    "standard":      "gpt-4o",
    "transcription": "whisper-1",
}

TIMEOUT_SECONDS = 120
MAX_RETRIES     = 3
RETRY_DELAY     = 2

MAX_TOKENS = {
    "summary":   2048,
    "questions": 8192,
    "feedback":  4096,
    "exam":      4096,
    "notes":     4096,
}

def get_client():
    from openai import OpenAI
    return OpenAI(
        api_key=settings.OPENAI_API_KEY,
        timeout=TIMEOUT_SECONDS,
        max_retries=MAX_RETRIES,
    )

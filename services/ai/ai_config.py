MODELS = {
    "fast": "gpt-4o-mini",        # summaries, simple questions
    "standard": "gpt-4o",         # essay feedback, complex questions
    "transcription": "whisper-1",  # audio transcription
}

FALLBACK_ORDER = ["openai", "gemini", "anthropic"]  # stretch goal

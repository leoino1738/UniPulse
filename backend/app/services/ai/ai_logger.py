"""
AI call logging utility.

Usage (Tvisha — call this after every OpenAI API response):

    from services.ai.ai_logger import log_ai_call
    import time

    start = time.perf_counter()
    response = client.chat.completions.create(...)
    latency_ms = (time.perf_counter() - start) * 1000

    log_ai_call(
        model=response.model,
        call_type="question_generation",   # describe what the call is for
        prompt_tokens=response.usage.prompt_tokens,
        completion_tokens=response.usage.completion_tokens,
        latency_ms=latency_ms,
    )

Querying logs:
    # See all AI calls
    docker compose logs api | grep '"event": "ai_call"'

    # Summarise token usage per model
    docker compose logs api | grep '"event": "ai_call"' | python3 -c "
    import sys, json
    from collections import defaultdict
    totals = defaultdict(int)
    for line in sys.stdin:
        try:
            d = json.loads(line.split('unipulse.ai ')[-1])
            totals[d['model']] += d['total_tokens']
        except: pass
    for m, t in sorted(totals.items()): print(f'{m}: {t:,} tokens')
    "
"""

import json
import logging
import time

logger = logging.getLogger("unipulse.ai")

# Log a WARNING if a single API call exceeds this many tokens
ALERT_TOKEN_THRESHOLD = 10_000


def log_ai_call(
    model: str,
    call_type: str,
    prompt_tokens: int,
    completion_tokens: int,
    latency_ms: float,
) -> None:
    """Log one OpenAI API call with token counts and latency.

    Args:
        model:             Model name returned by the API (e.g. "gpt-4o-mini").
        call_type:         Human-readable label for what this call does
                           (e.g. "question_generation", "summarisation").
        prompt_tokens:     response.usage.prompt_tokens
        completion_tokens: response.usage.completion_tokens
        latency_ms:        Wall-clock time for the API call in milliseconds.
    """
    total_tokens = prompt_tokens + completion_tokens

    logger.info(json.dumps({
        "event":             "ai_call",
        "model":             model,
        "call_type":         call_type,
        "prompt_tokens":     prompt_tokens,
        "completion_tokens": completion_tokens,
        "total_tokens":      total_tokens,
        "latency_ms":        round(latency_ms, 2),
    }))

    if total_tokens > ALERT_TOKEN_THRESHOLD:
        logger.warning(
            f"High token usage alert: {total_tokens:,} tokens in single call "
            f"(model={model}, type={call_type})"
        )

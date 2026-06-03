import hashlib
import json
import logging
from typing import Any, List, Optional

from redis import Redis

from config import settings

logger = logging.getLogger(__name__)

QUESTIONS_TTL = 86400  # 24 hours
AI_CACHE_TTL = 86400  # 24 hours for generic AI outputs


def _get_redis() -> Redis:
    return Redis.from_url(settings.REDIS_URL, decode_responses=True)


# ── Generic AI-output cache (summaries, notes, exam questions, …) ──────────────


def make_content_key(prefix: str, content: str, **params: Any) -> str:
    """Build a cache key from a content hash plus any extra parameters, so any
    AI output can be cached/reused for identical inputs (X-S4)."""
    digest = hashlib.sha256(content.encode("utf-8")).hexdigest()[:32]
    parts = "_".join(f"{k}={params[k]}" for k in sorted(params))
    return f"{prefix}:{digest}:{parts}" if parts else f"{prefix}:{digest}"


def cache_get(key: str) -> Optional[Any]:
    try:
        data = _get_redis().get(key)
        if data:
            logger.info(f"AI cache hit: {key}")
            return json.loads(data)
    except Exception as e:
        logger.warning(f"Redis read failed (cache miss assumed): {e}")
    return None


def cache_set(key: str, value: Any, ttl: int = AI_CACHE_TTL) -> None:
    try:
        _get_redis().setex(key, ttl, json.dumps(value))
        logger.info(f"AI cache set: {key} (TTL {ttl}s)")
    except Exception as e:
        logger.warning(f"Redis write failed (not cached): {e}")


def make_cache_key(
    material_id: int,
    count: int,
    difficulty: str,
    question_types: List[str],
    chunk_id: Optional[int] = None,
) -> str:
    types_part = "_".join(sorted(question_types))
    key = f"questions:{material_id}:{count}:{difficulty}:{types_part}"
    # Per-chunk generation must not collide on the same material-level key.
    if chunk_id is not None:
        key = f"{key}:chunk{chunk_id}"
    return key


def get_cached_questions(key: str) -> Optional[list]:
    try:
        data = _get_redis().get(key)
        if data:
            logger.info(f"Cache hit: {key}")
            return json.loads(data)
    except Exception as e:
        logger.warning(f"Redis read failed (cache miss assumed): {e}")
    return None


def set_cached_questions(key: str, questions: list, ttl: int = QUESTIONS_TTL) -> None:
    try:
        _get_redis().setex(key, ttl, json.dumps(questions))
        logger.info(f"Cached {len(questions)} questions → {key} (TTL {ttl}s)")
    except Exception as e:
        logger.warning(f"Redis write failed (questions not cached): {e}")

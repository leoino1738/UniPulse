import json
import logging
from typing import List, Optional

from redis import Redis

from config import settings

logger = logging.getLogger(__name__)

QUESTIONS_TTL = 86400  # 24 hours


def _get_redis() -> Redis:
    return Redis.from_url(settings.REDIS_URL, decode_responses=True)


def make_cache_key(
    material_id: int,
    count: int,
    difficulty: str,
    question_types: List[str],
) -> str:
    types_part = "_".join(sorted(question_types))
    return f"questions:{material_id}:{count}:{difficulty}:{types_part}"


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

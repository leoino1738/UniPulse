import json
import logging
import time
from typing import Any, TypeVar, Type

from pydantic import BaseModel, ValidationError
from services.ai.ai_config import get_client, MAX_TOKENS, RETRY_DELAY, MAX_RETRIES

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)


def load_prompt(filename: str) -> str:
    """Load a prompt from the prompts/ directory."""
    import os
    path = os.path.join(os.path.dirname(__file__), "prompts", filename)
    with open(path) as f:
        return f.read().strip()


def call_ai(
    system_prompt: str,
    user_prompt: str,
    response_schema: Type[T],
    model: str = "gpt-4o-mini",
    max_tokens_key: str = "summary",
    attachments: list[dict[str, Any]] | None = None,
) -> T:
    """
    Standard AI call pattern for the whole team.

    - Loads system prompt from file
    - Sends to OpenAI with JSON mode
    - Validates response against a Pydantic schema
    - Retries on failure up to MAX_RETRIES times
    - Raises RuntimeError if all retries fail

    Usage:
        result = call_ai(
            system_prompt=load_prompt("summariser_system.txt"),
            user_prompt=f"Summarise this:\\n\\n{extracted_text}",
            response_schema=SummaryResponse,
            model=MODELS["fast"],
            max_tokens_key="summary",
        )
    """
    from config import settings

    if settings.AI_STUB_MODE:
        from services.ai.ai_stub import build_stub

        logger.warning(
            "AI_STUB_MODE enabled — returning stub for %s (no OpenAI call)",
            response_schema.__name__,
        )
        return build_stub(response_schema)

    client = get_client()
    last_error = None

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            user_content: str | list[dict[str, Any]]
            if attachments:
                user_content = [{"type": "text", "text": user_prompt}, *attachments]
            else:
                user_content = user_prompt

            response = client.chat.completions.create(
                model=model,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user",   "content": user_content},
                ],
                max_tokens=MAX_TOKENS.get(max_tokens_key, 500),
            )

            raw = response.choices[0].message.content
            data = json.loads(raw)
            validated = response_schema(**data)

            logger.info(
                f"AI call success — model={model} "
                f"tokens={response.usage.total_tokens} attempt={attempt}"
            )
            return validated

        except (json.JSONDecodeError, ValidationError) as e:
            logger.warning(f"AI output invalid (attempt {attempt}): {e}")
            last_error = e

        except Exception as e:
            logger.warning(f"AI call failed (attempt {attempt}): {e}")
            last_error = e

        if attempt < MAX_RETRIES:
            time.sleep(RETRY_DELAY)

    raise RuntimeError(
        f"AI call failed after {MAX_RETRIES} attempts: {last_error}"
    )

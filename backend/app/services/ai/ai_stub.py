"""Schema-valid AI stubs for E2E / offline runs.

When ``settings.AI_STUB_MODE`` is on, ``call_ai`` returns ``build_stub(schema)``
instead of calling OpenAI. The builder introspects any Pydantic response schema
and fills every field with a structurally-valid placeholder, so the full
request → validate → persist → render path runs without a real model.

Never enable AI_STUB_MODE in production.
"""

import logging
from enum import Enum
from typing import Any, Literal, Union, get_args, get_origin

from pydantic import BaseModel

logger = logging.getLogger(__name__)

_STUB_TEXT = "Sample content produced in AI stub mode for end-to-end testing."


def _stub_for(annotation: Any) -> Any:
    origin = get_origin(annotation)

    # Optional[X] / Union[...] — use the first non-None member.
    if origin is Union:
        members = [a for a in get_args(annotation) if a is not type(None)]
        return _stub_for(members[0]) if members else None

    # Literal["a", "b"] — first allowed value.
    if origin is Literal:
        return get_args(annotation)[0]

    # list[X] / tuple[X, ...] — a single representative element.
    if origin in (list, tuple):
        args = get_args(annotation)
        return [_stub_for(args[0])] if args else []

    if origin in (dict,):
        return {}

    # Nested Pydantic model — recurse.
    if isinstance(annotation, type) and issubclass(annotation, BaseModel):
        return build_stub(annotation)

    # Enum — first member's value.
    if isinstance(annotation, type) and issubclass(annotation, Enum):
        return list(annotation)[0].value

    if annotation is str:
        return _STUB_TEXT
    if annotation is bool:
        return True
    if annotation is int:
        return 1
    if annotation is float:
        return 1.0

    # Fallback for Any / unparameterised containers.
    return _STUB_TEXT


def _generic_values(model: type[BaseModel]) -> dict[str, Any]:
    return {name: _stub_for(field.annotation) for name, field in model.model_fields.items()}


# ── Per-schema overrides ───────────────────────────────────────────────────────
# Some schemas enforce semantic validators the generic builder can't satisfy
# (e.g. "criteria must cover all four rubric dimensions"). Keyed by class name.

_REQUIRED_CRITERIA = ["argument", "structure", "evidence", "clarity"]


def _stub_feedback_response(model: type[BaseModel]) -> BaseModel:
    """FeedbackResponse requires all four rubric criteria, each scored 1–10."""
    criterion_type = get_args(model.model_fields["criteria"].annotation)[0]
    values = _generic_values(model)
    values["overall_score"] = 7.0
    values["criteria"] = [
        criterion_type(criterion=name, score=7.0, comments=_STUB_TEXT, suggestions=_STUB_TEXT)
        for name in _REQUIRED_CRITERIA
    ]
    return model(**values)


_OVERRIDES = {
    "FeedbackResponse": _stub_feedback_response,
}


def build_stub(model: type[BaseModel]) -> BaseModel:
    """Build a validated, placeholder-filled instance of a Pydantic schema."""
    override = _OVERRIDES.get(model.__name__)
    if override is not None:
        return override(model)
    return model(**_generic_values(model))

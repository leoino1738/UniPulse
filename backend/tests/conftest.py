import os

# Some code paths construct OpenAI() directly (audio transcription, image OCR).
# The SDK raises at construction if no key is present. Tests mock the *calls*,
# not the constructor, so guarantee a dummy key exists — otherwise the suite
# passes only where a real key happens to be in the environment (e.g. a dev
# .env) and fails in CI, which has none. setdefault keeps any real key intact.
os.environ.setdefault("OPENAI_API_KEY", "sk-test-dummy-key")

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.pool import StaticPool

from main import app
from models.base import get_session


@pytest.fixture(autouse=True)
def _flush_ai_cache():
    """Start every test with an empty Redis.

    The AI layer caches outputs in Redis (services/ai/cache.py, 24h TTL). Without
    this, a cached response from an earlier test can satisfy a call that a later
    test expects to mock — making assertions on prompt/model selection flaky and
    order-dependent. Flushing up front keeps the suite deterministic.
    """
    from config import settings

    try:
        from redis import Redis

        Redis.from_url(settings.REDIS_URL, decode_responses=True).flushdb()
    except Exception:
        # No Redis available (e.g. pure unit run) — cache calls already no-op.
        pass
    yield


@pytest.fixture(name="db_session")
def db_session_fixture():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


@pytest.fixture(name="client")
def client_fixture(db_session: Session):
    def get_session_override():
        return db_session

    app.dependency_overrides[get_session] = get_session_override
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()

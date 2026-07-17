"""Shared test fixtures.

Point the process-wide database at a temp location (so tests never write
``chess_coach.db`` into the repo), and give every test its own isolated
Database via a dependency override so cache state can't leak between tests.
"""

import os
import tempfile

# Must be set before app.config caches Settings (app.main reads it at import).
os.environ["COACH_DATABASE_PATH"] = os.path.join(
    tempfile.gettempdir(), "chess_coach_test_singleton.db"
)

# Pin every LLM-related setting to its documented default so the suite is
# deterministic regardless of what the developer's local .env enables
# (env vars take precedence over .env in pydantic-settings).
os.environ["COACH_LLM_PROVIDER"] = "fake"
os.environ["COACH_NARRATION_MODE"] = "template"
os.environ["COACH_OPENAI_API_KEY"] = ""
os.environ["COACH_ANTHROPIC_API_KEY"] = ""
os.environ["COACH_OPENAI_POLISH_MODEL"] = "gpt-4.1-nano"
os.environ["COACH_OPENAI_PREMIUM_MODEL"] = "gpt-4.1"
os.environ["COACH_LLM_MAX_OUTPUT_TOKENS"] = "120"
os.environ["COACH_MAX_LLM_CALLS_PER_REVIEW"] = "0"
os.environ["COACH_AGENT_MAX_TOKENS"] = "2000"

import pytest  # noqa: E402

from app.db import Database, get_database  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def isolated_db(tmp_path):
    """Fresh, per-test SQLite database wired in via dependency override."""
    db = Database(str(tmp_path / "test.db"))
    app.dependency_overrides[get_database] = lambda: db
    yield db
    app.dependency_overrides.pop(get_database, None)
    db.close()

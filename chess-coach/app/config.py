"""Application configuration.

All settings can be overridden with environment variables prefixed ``COACH_``
(e.g. ``COACH_STOCKFISH_PATH``) or via a local ``.env`` file.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="COACH_",
        env_file=".env",
        extra="ignore",
    )

    app_name: str = "Chess Coach API"
    version: str = "0.1.0"

    # Path to the Stockfish UCI binary. "stockfish" is resolved on PATH.
    stockfish_path: str = "stockfish"

    # SQLite database file for caching analyses + explanations.
    database_path: str = "chess_coach.db"

    # Coaching LLM provider: "fake" (default: deterministic fallback answers,
    # no API key needed), "anthropic", or "openai". COACH_LLM_PROVIDER.
    llm_provider: str = "fake"
    # Model id for the real agent (e.g. "claude-opus-4-8" or "gpt-5-nano").
    llm_model: str = "claude-opus-4-8"
    # Optional explicit key; if empty, the Anthropic SDK reads ANTHROPIC_API_KEY.
    anthropic_api_key: str = ""
    # Reasoning effort for GPT-5 family agents (llm_provider == "openai"):
    # "minimal" | "low" | "medium" | "high". Kept low because reasoning tokens
    # come out of the same completion budget as the visible answer.
    openai_reasoning_effort: str = "low"

    # ── Narration (economics) ────────────────────────────────────────────
    # Deterministic templates are the default explanation engine; OpenAI is an
    # optional rewrite/polish layer, never the chess brain.
    #   template       — zero LLM calls (default)
    #   openai_polish  — template first, then a tiny rewrite payload to OpenAI
    #   openai_premium — structured evidence payload to the premium model
    #   hybrid         — polish for moves/follow-ups, premium for game summaries
    narration_mode: str = "template"
    # Shared with the "openai" agent provider; if empty, the OpenAI SDK reads
    # OPENAI_API_KEY.
    openai_api_key: str = ""
    openai_polish_model: str = "gpt-4.1-nano"
    openai_premium_model: str = "gpt-4.1"
    llm_max_output_tokens: int = 120
    # LLM call budget for one full-game review (summary + critical moments).
    # 0 = free/template mode: game reviews never call OpenAI.
    max_llm_calls_per_review: int = 0

    # Agent budgets: engine depth for the agent's own tool probes, how many tool
    # calls one coaching request may spend, and the response token cap.
    agent_probe_depth: int = 14
    agent_max_tool_calls: int = 12
    agent_max_tokens: int = 2000

    # In-memory engine analysis cache entries (0 disables). The agent frequently
    # re-visits positions (briefing + probes + grounding repairs), so this keeps
    # a coaching request from paying for the same search twice.
    engine_cache_size: int = 512

    # Optional knowledge providers. Empty = provider reports "not configured"
    # and the app runs normally without it. COACH_TABLEBASE_PATH points at a
    # local Syzygy directory; COACH_OPENING_DATA_PATH at a JSON list of
    # {"moves", "eco", "name"} rows (a small built-in dataset is the default).
    tablebase_path: str = ""
    opening_data_path: str = ""


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()

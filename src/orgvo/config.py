import json
import os
from dataclasses import dataclass, fields
from pathlib import Path

from entsearch.data import ROOT

ENV = {"qdrant_url": "ORGVO_QDRANT_URL", "models_url": "ORGVO_MODELS_URL", "database_url": "ORGVO_DATABASE_URL",
       "fts_path": "ORGVO_FTS_PATH", "docstore_path": "ORGVO_DOCSTORE_PATH", "redis_url": "ORGVO_REDIS_URL",
       "bm25_stats_path": "ORGVO_BM25_STATS_PATH", "live_path": "ORGVO_LIVE_PATH",
       "uploads_path": "ORGVO_UPLOADS_PATH",
       "api_url": "ORGVO_API_URL", "mcp_url": "ORGVO_MCP_URL", "slack_users": "ORGVO_SLACK_USERS",
       "proactive_per_hour": "ORGVO_PROACTIVE_PER_HOUR", "triage_model": "ORGVO_TRIAGE_MODEL"}


@dataclass(frozen=True)
class Settings:
    qdrant_url: str = "http://127.0.0.1:6333"
    models_url: str = "http://127.0.0.1:8766"
    database_url: str = "postgresql+asyncpg://orgvo:orgvo@127.0.0.1:5432/orgvo"
    fts_path: Path = ROOT / "data/index/fts.sqlite"
    docstore_path: Path = ROOT / "data/index/docstore.sqlite"
    redis_url: str = "redis://127.0.0.1:6379/0"
    bm25_stats_path: Path = ROOT / "data/index/bm25.json"
    live_path: Path = ROOT / "data/orgvo/live.sqlite"
    uploads_path: Path = ROOT / "data/orgvo/uploads"
    api_url: str = "http://127.0.0.1:8000"
    mcp_url: str = "http://127.0.0.1:8765/mcp"
    slack_users: str = "{}"
    proactive_per_hour: str = "20"
    triage_model: str = "gpt-6-luna"

    @classmethod
    def from_env(cls) -> "Settings":
        env = {f.name: os.environ[ENV[f.name]] for f in fields(cls) if ENV[f.name] in os.environ}
        return cls(**{k: Path(v) if k.endswith("_path") else v for k, v in env.items()})

    def slack_user_map(self) -> dict[str, str]:
        return json.loads(self.slack_users)

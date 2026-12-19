"""Application configuration loaded from environment variables."""

from dataclasses import dataclass
import os
from pathlib import Path

from dotenv import load_dotenv

# Load backend/.env if present; never overrides already-exported env vars.
_BACKEND_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(_BACKEND_ROOT / ".env")


@dataclass(frozen=True)
class Settings:
    """Immutable backend configuration."""

    app_name: str = "CHECKMATE ZERO API"
    app_version: str = "0.1.0"
    api_prefix: str = "/api/v1"
    stockfish_path: str = os.getenv("STOCKFISH_PATH", "").strip()
    host: str = os.getenv("HOST", "127.0.0.1").strip() or "127.0.0.1"
    port: int = int(os.getenv("PORT", "8000"))
    frontend_origin: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").strip()
    engine_timeout_buffer_sec: float = 2.0

    @property
    def cors_origins(self) -> list[str]:
        """Support single origin or comma-separated origins."""
        origins = [o.strip() for o in self.frontend_origin.split(",") if o.strip()]
        return origins or ["http://localhost:5173"]


settings = Settings()

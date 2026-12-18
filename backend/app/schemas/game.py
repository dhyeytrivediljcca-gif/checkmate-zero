"""Pydantic request and response schemas for the CHECKMATE ZERO API."""

from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class DifficultyLevel(str, Enum):
    """Supported Stockfish difficulty presets."""

    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"
    EXPERT = "expert"
    MAXIMUM = "maximum"


class PlayerColor(str, Enum):
    """Side chosen by the human player."""

    WHITE = "white"
    BLACK = "black"


GameStatus = Literal["playing", "checkmate", "stalemate", "draw"]
TurnColor = Literal["white", "black"]


class HealthResponse(BaseModel):
    """Health and engine readiness response."""

    status: Literal["ok", "degraded"]
    engine_available: bool
    engine_name: str | None = None


class GameStartRequest(BaseModel):
    """Optional configuration when starting or restarting a game."""

    difficulty: DifficultyLevel = Field(default=DifficultyLevel.EXPERT)
    player_color: PlayerColor = Field(default=PlayerColor.WHITE)

    @field_validator("difficulty", mode="before")
    @classmethod
    def normalize_difficulty(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("player_color", mode="before")
    @classmethod
    def normalize_color(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value


class GameStartResponse(BaseModel):
    """Initial board state returned on game start or restart."""

    fen: str
    computer_move: str | None = None
    status: GameStatus = "playing"
    turn: TurnColor = "white"
    is_check: bool = False
    winner: TurnColor | None = None
    termination: str | None = None


class MoveRequest(BaseModel):
    """Stateless move submission containing current FEN, UCI move, and difficulty."""

    fen: str = Field(..., min_length=10, max_length=128)
    move: str = Field(..., min_length=4, max_length=5)
    difficulty: DifficultyLevel = Field(default=DifficultyLevel.EXPERT)

    @field_validator("fen")
    @classmethod
    def strip_fen(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("FEN must not be empty.")
        return cleaned

    @field_validator("move")
    @classmethod
    def normalize_move(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if len(cleaned) not in (4, 5):
            raise ValueError("Move must be in 4- or 5-character UCI notation (e.g. e2e4 or e7e8q).")
        return cleaned

    @field_validator("difficulty", mode="before")
    @classmethod
    def normalize_difficulty(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value


class MoveResponse(BaseModel):
    """Result after validating human move and computing Stockfish response."""

    human_move: str
    computer_move: str | None = None
    fen: str
    status: GameStatus
    turn: TurnColor
    is_check: bool
    winner: TurnColor | None = None
    termination: str | None = None

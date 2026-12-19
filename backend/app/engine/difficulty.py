"""Stockfish difficulty presets and host-aware UCI option calculation."""

from dataclasses import dataclass
import os

import chess.engine

from app.schemas.game import DifficultyLevel


@dataclass(frozen=True)
class DifficultyProfile:
    """Search limits and UCI configuration for a difficulty tier."""

    level: DifficultyLevel
    time_limit_sec: float
    depth: int | None
    skill_level: int
    threads: int
    hash_mb: int

    def to_limit(self) -> chess.engine.Limit:
        """Convert profile into a python-chess engine Limit."""
        return chess.engine.Limit(time=self.time_limit_sec, depth=self.depth)


def _practical_host_threads() -> int:
    """Choose a practical thread count capped to avoid starving the API server."""
    cpus = os.cpu_count() or 1
    return max(1, min(4, cpus))


DIFFICULTY_PROFILES: dict[DifficultyLevel, DifficultyProfile] = {
    DifficultyLevel.EASY: DifficultyProfile(
        level=DifficultyLevel.EASY,
        time_limit_sec=0.08,
        depth=2,
        skill_level=2,
        threads=1,
        hash_mb=16,
    ),
    DifficultyLevel.MEDIUM: DifficultyProfile(
        level=DifficultyLevel.MEDIUM,
        time_limit_sec=0.25,
        depth=6,
        skill_level=8,
        threads=1,
        hash_mb=32,
    ),
    DifficultyLevel.HARD: DifficultyProfile(
        level=DifficultyLevel.HARD,
        time_limit_sec=0.75,
        depth=12,
        skill_level=14,
        threads=2 if (os.cpu_count() or 1) >= 2 else 1,
        hash_mb=64,
    ),
    DifficultyLevel.EXPERT: DifficultyProfile(
        level=DifficultyLevel.EXPERT,
        time_limit_sec=1.5,
        depth=16,
        skill_level=18,
        threads=_practical_host_threads(),
        hash_mb=64,
    ),
    DifficultyLevel.MAXIMUM: DifficultyProfile(
        level=DifficultyLevel.MAXIMUM,
        time_limit_sec=3.0,
        depth=22,
        skill_level=20,
        threads=_practical_host_threads(),
        hash_mb=128,
    ),
}


def get_difficulty_profile(level: DifficultyLevel) -> DifficultyProfile:
    """Resolve a validated DifficultyLevel into its search profile."""
    return DIFFICULTY_PROFILES[level]

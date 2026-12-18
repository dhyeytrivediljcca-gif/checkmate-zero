"""Thread-safe Stockfish process lifecycle and move calculation manager."""

import concurrent.futures
import logging
from pathlib import Path
import shutil
import threading

import chess
import chess.engine

from app.core.config import settings
from app.engine.difficulty import DifficultyProfile, get_difficulty_profile
from app.schemas.game import DifficultyLevel

logger = logging.getLogger(__name__)


class EngineError(RuntimeError):
    """Base sanitized engine exception safe to map to HTTP responses."""


class EngineUnavailableError(EngineError):
    """Raised when the Stockfish binary is missing, unconfigured, or crashed."""


class EngineTimeoutError(EngineError):
    """Raised when Stockfish exceeds the allowed calculation window."""


class EngineIllegalMoveError(EngineError):
    """Raised if the engine ever fails to return a valid legal move."""


class StockfishManager:
    """Manages a single Stockfish UCI subprocess safely across concurrent requests."""

    def __init__(self, binary_path: str = "") -> None:
        self._configured_path = binary_path.strip()
        self._lock = threading.Lock()
        self._engine: chess.engine.SimpleEngine | None = None
        self._engine_name: str | None = None

    def _resolve_binary_path(self) -> str:
        """Resolve configured STOCKFISH_PATH or fallback to PATH lookup without leaking paths."""
        if self._configured_path:
            candidate = Path(self._configured_path)
            if candidate.is_file():
                return str(candidate)
            logger.error("Configured STOCKFISH_PATH does not point to a valid file.")
            raise EngineUnavailableError("Chess engine is not available.")

        discovered = shutil.which("stockfish")
        if discovered:
            return discovered

        logger.error("STOCKFISH_PATH is unset and 'stockfish' was not found on PATH.")
        raise EngineUnavailableError("Chess engine is not configured or installed.")

    def _open_engine(self) -> None:
        """Launch Stockfish via python-chess SimpleEngine."""
        binary = self._resolve_binary_path()
        try:
            self._engine = chess.engine.SimpleEngine.popen_uci(binary)
            self._engine_name = self._engine.id.get("name", "Stockfish")
            logger.info("Stockfish engine initialized: %s", self._engine_name)
        except (FileNotFoundError, PermissionError, OSError, chess.engine.EngineError) as exc:
            self._engine = None
            self._engine_name = None
            logger.exception("Failed to initialize Stockfish engine: %s", exc)
            raise EngineUnavailableError("Chess engine could not be started.") from exc

    def startup(self) -> None:
        """Attempt initial startup during app boot without crashing the API if binary is absent."""
        with self._lock:
            try:
                if self._engine is None:
                    self._open_engine()
            except EngineUnavailableError:
                logger.warning("Server starting in degraded mode without an active Stockfish engine.")

    def shutdown(self) -> None:
        """Cleanly terminate the Stockfish subprocess."""
        with self._lock:
            self._close_engine_unlocked()

    def _close_engine_unlocked(self) -> None:
        if self._engine is not None:
            try:
                self._engine.quit()
            except Exception:
                try:
                    self._engine.close()
                except Exception:
                    pass
            finally:
                self._engine = None
                self._engine_name = None

    def health_check(self) -> tuple[bool, str | None]:
        """Verify whether Stockfish is alive and responsive."""
        with self._lock:
            if self._engine is None:
                try:
                    self._open_engine()
                except EngineUnavailableError:
                    return False, None
            assert self._engine is not None
            try:
                self._engine.ping()
                return True, self._engine_name
            except Exception as exc:
                logger.warning("Stockfish health ping failed: %s", exc)
                self._close_engine_unlocked()
                return False, None

    def _apply_profile_unlocked(self, profile: DifficultyProfile) -> None:
        """Configure only UCI options advertised by the connected Stockfish binary."""
        assert self._engine is not None
        available = self._engine.options
        options_to_set: dict[str, int | bool] = {}

        if "UCI_LimitStrength" in available:
            options_to_set["UCI_LimitStrength"] = False
        if "Skill Level" in available:
            options_to_set["Skill Level"] = profile.skill_level
        if "Threads" in available:
            opt = available["Threads"]
            threads = profile.threads
            if opt.min is not None:
                threads = max(opt.min, threads)
            if opt.max is not None:
                threads = min(opt.max, threads)
            options_to_set["Threads"] = threads
        if "Hash" in available:
            opt = available["Hash"]
            hash_mb = profile.hash_mb
            if opt.min is not None:
                hash_mb = max(opt.min, hash_mb)
            if opt.max is not None:
                hash_mb = min(opt.max, hash_mb)
            options_to_set["Hash"] = hash_mb

        if options_to_set:
            self._engine.configure(options_to_set)

    def _play_with_timeout_unlocked(
        self,
        board: chess.Board,
        profile: DifficultyProfile,
    ) -> chess.engine.PlayResult:
        """Execute engine.play with a hard wall-clock timeout guard."""
        assert self._engine is not None
        self._apply_profile_unlocked(profile)
        limit = profile.to_limit()
        hard_timeout = profile.time_limit_sec + settings.engine_timeout_buffer_sec

        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            future = pool.submit(self._engine.play, board, limit)
            try:
                return future.result(timeout=hard_timeout)
            except concurrent.futures.TimeoutError as exc:
                logger.error("Stockfish timed out after %.2fs.", hard_timeout)
                self._close_engine_unlocked()
                raise EngineTimeoutError("Chess engine timed out while calculating a move.") from exc

    def choose_move(self, board: chess.Board, difficulty: DifficultyLevel) -> chess.Move:
        """Calculate and verify a legal Stockfish move for an isolated board copy."""
        if board.is_game_over(claim_draw=False):
            raise EngineIllegalMoveError("Cannot calculate a move for a finished game.")

        profile = get_difficulty_profile(difficulty)
        # Copy the board so the engine never mutates caller state unexpectedly.
        board_copy = board.copy(stack=False)

        with self._lock:
            if self._engine is None:
                self._open_engine()

            try:
                result = self._play_with_timeout_unlocked(board_copy, profile)
            except (chess.engine.EngineTerminatedError, chess.engine.EngineError, BrokenPipeError, OSError) as exc:
                logger.warning("Stockfish process failed (%s); attempting one clean restart.", exc)
                self._close_engine_unlocked()
                self._open_engine()
                try:
                    result = self._play_with_timeout_unlocked(board_copy, profile)
                except EngineError:
                    raise
                except Exception as retry_exc:
                    logger.exception("Stockfish retry failed: %s", retry_exc)
                    self._close_engine_unlocked()
                    raise EngineUnavailableError("Chess engine failed to compute a move.") from retry_exc

        move = result.move
        if move is None or move not in board.legal_moves:
            logger.error("Engine returned null or illegal move: %s", move)
            raise EngineIllegalMoveError("Chess engine returned an invalid move.")

        return move


stockfish_manager = StockfishManager(settings.stockfish_path)

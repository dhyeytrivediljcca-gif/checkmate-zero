"""Stateless chess board validation and game-state evaluation."""

from dataclasses import dataclass

import chess

from app.schemas.game import GameStatus, TurnColor


class InvalidFenError(ValueError):
    """Raised when an incoming FEN string is syntactically or legally invalid."""


@dataclass(frozen=True)
class BoardStatus:
    """Structured snapshot of a chess position's state."""

    status: GameStatus
    turn: TurnColor
    is_check: bool
    winner: TurnColor | None
    termination: str | None

    @property
    def is_game_over(self) -> bool:
        return self.status != "playing"


def create_starting_board() -> chess.Board:
    """Return a fresh isolated board at the standard starting position."""
    return chess.Board()


def validate_fen(fen: str) -> chess.Board:
    """Parse and strictly validate a FEN string into an isolated chess.Board."""
    if not isinstance(fen, str) or len(fen) > 128:
        raise InvalidFenError("Invalid FEN format.")
    try:
        board = chess.Board(fen)
    except ValueError as exc:
        raise InvalidFenError("Malformed FEN string.") from exc

    # Ensure position obeys chess legality rules (exact king count, no illegal checks, etc.).
    if not board.is_valid():
        raise InvalidFenError("FEN represents an illegal chess position.")

    return board


def get_board_status(board: chess.Board) -> BoardStatus:
    """Detect ongoing play, checkmate, stalemate, and draw conditions."""
    turn: TurnColor = "white" if board.turn == chess.WHITE else "black"
    is_check = board.is_check()

    if board.is_checkmate():
        winner: TurnColor = "black" if board.turn == chess.WHITE else "white"
        return BoardStatus(
            status="checkmate",
            turn=turn,
            is_check=True,
            winner=winner,
            termination="checkmate",
        )

    if board.is_stalemate():
        return BoardStatus(
            status="stalemate",
            turn=turn,
            is_check=False,
            winner=None,
            termination="stalemate",
        )

    if board.is_insufficient_material():
        return BoardStatus(
            status="draw",
            turn=turn,
            is_check=is_check,
            winner=None,
            termination="insufficient_material",
        )

    if board.is_seventyfive_moves() or board.can_claim_fifty_moves():
        return BoardStatus(
            status="draw",
            turn=turn,
            is_check=is_check,
            winner=None,
            termination="fifty_move_rule",
        )

    if board.is_fivefold_repetition() or board.is_repetition(3):
        return BoardStatus(
            status="draw",
            turn=turn,
            is_check=is_check,
            winner=None,
            termination="repetition",
        )

    return BoardStatus(
        status="playing",
        turn=turn,
        is_check=is_check,
        winner=None,
        termination=None,
    )

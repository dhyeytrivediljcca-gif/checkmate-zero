"""UCI move parsing, legality validation, and safe board updates."""

import re

import chess

from app.chess.board_manager import get_board_status

_UCI_PATTERN = re.compile(r"^[a-h][1-8][a-h][1-8][qrbn]?$")


class MoveValidationError(ValueError):
    """Base error for invalid or illegal move requests."""


class InvalidMoveFormatError(MoveValidationError):
    """Raised when a move does not follow UCI notation."""


class GameAlreadyOverError(MoveValidationError):
    """Raised when a move is attempted on a finished position."""


class IllegalMoveError(MoveValidationError):
    """Raised when a syntactically valid UCI move is illegal in the position."""


def validate_and_apply_uci(board: chess.Board, uci_move: str) -> chess.Move:
    """Validate game state, UCI syntax, and legality, then push the move onto board."""
    status = get_board_status(board)
    if status.is_game_over:
        raise GameAlreadyOverError("Game is already over; no further moves are allowed.")

    normalized = uci_move.strip().lower()
    if not _UCI_PATTERN.match(normalized):
        raise InvalidMoveFormatError("Invalid UCI move notation.")

    try:
        move = chess.Move.from_uci(normalized)
    except ValueError as exc:
        raise InvalidMoveFormatError("Invalid UCI move notation.") from exc

    if move not in board.legal_moves:
        raise IllegalMoveError(f"Illegal move: {normalized}.")

    board.push(move)
    return move

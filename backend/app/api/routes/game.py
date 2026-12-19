"""Game endpoints for starting, restarting, and playing moves against Stockfish."""

import asyncio

from fastapi import APIRouter, Body, HTTPException, status

from app.chess.board_manager import (
    InvalidFenError,
    create_starting_board,
    get_board_status,
    validate_fen,
)
from app.chess.move_validator import (
    GameAlreadyOverError,
    IllegalMoveError,
    InvalidMoveFormatError,
    validate_and_apply_uci,
)
from app.engine.stockfish_manager import (
    EngineError,
    EngineTimeoutError,
    EngineUnavailableError,
    stockfish_manager,
)
from app.schemas.game import (
    GameStartRequest,
    GameStartResponse,
    MoveRequest,
    MoveResponse,
    PlayerColor,
)

router = APIRouter(prefix="/game", tags=["game"])


def _raise_engine_http_error(exc: EngineError) -> None:
    """Map internal engine errors to safe HTTP status codes."""
    if isinstance(exc, EngineTimeoutError):
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=str(exc),
        ) from exc
    if isinstance(exc, EngineUnavailableError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Chess engine could not complete the move calculation.",
    ) from exc


async def _initialize_new_game(payload: GameStartRequest) -> GameStartResponse:
    """Create a fresh starting board, letting Stockfish move first if player chose Black."""
    board = create_starting_board()
    computer_move_uci: str | None = None

    if payload.player_color == PlayerColor.BLACK:
        try:
            engine_move = await asyncio.to_thread(
                stockfish_manager.choose_move, board, payload.difficulty
            )
        except EngineError as exc:
            _raise_engine_http_error(exc)
        board.push(engine_move)
        computer_move_uci = engine_move.uci()

    board_status = get_board_status(board)
    return GameStartResponse(
        fen=board.fen(),
        computer_move=computer_move_uci,
        status=board_status.status,
        turn=board_status.turn,
        is_check=board_status.is_check,
        winner=board_status.winner,
        termination=board_status.termination,
    )


@router.post("/start", response_model=GameStartResponse)
async def start_game(
    payload: GameStartRequest = Body(default_factory=GameStartRequest),
) -> GameStartResponse:
    """Start a new chess game and return its initial FEN."""
    return await _initialize_new_game(payload)


@router.post("/restart", response_model=GameStartResponse)
async def restart_game(
    payload: GameStartRequest = Body(default_factory=GameStartRequest),
) -> GameStartResponse:
    """Restart a chess game session and return a fresh initial FEN."""
    return await _initialize_new_game(payload)


@router.post("/move", response_model=MoveResponse)
async def play_move(payload: MoveRequest) -> MoveResponse:
    """Validate a human UCI move, apply it, and return Stockfish's response."""
    try:
        board = validate_fen(payload.fen)
        human_move = validate_and_apply_uci(board, payload.move)
    except GameAlreadyOverError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except (InvalidFenError, InvalidMoveFormatError, IllegalMoveError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    human_uci = human_move.uci()
    after_human = get_board_status(board)
    if after_human.is_game_over:
        return MoveResponse(
            human_move=human_uci,
            computer_move=None,
            fen=board.fen(),
            status=after_human.status,
            turn=after_human.turn,
            is_check=after_human.is_check,
            winner=after_human.winner,
            termination=after_human.termination,
        )

    try:
        engine_move = await asyncio.to_thread(
            stockfish_manager.choose_move, board, payload.difficulty
        )
    except EngineError as exc:
        _raise_engine_http_error(exc)

    board.push(engine_move)
    final_status = get_board_status(board)
    return MoveResponse(
        human_move=human_uci,
        computer_move=engine_move.uci(),
        fen=board.fen(),
        status=final_status.status,
        turn=final_status.turn,
        is_check=final_status.is_check,
        winner=final_status.winner,
        termination=final_status.termination,
    )

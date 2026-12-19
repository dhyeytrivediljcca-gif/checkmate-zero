import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  checkHealth,
  ChessApiError,
  requestComputerMove,
  restartGame as restartGameApi,
  startGame as startGameApi,
} from '../services/chessApi';
import type {
  BackendHealthState,
  DifficultyLevel,
  GameResult,
  GameStatus,
  MoveRecord,
} from '../types/chess';
import {
  evaluateChessPosition,
  getCapturedPiecesFromFen,
  parseUciMove,
} from '../utils/chessHelpers';

const INITIAL_CLOCK_SECONDS = 10 * 60; // 10 minutes per side

export interface PendingPromotion {
  from: Square;
  to: Square;
}

export function useChessGame(initialDifficulty: DifficultyLevel = 'expert') {
  const chessRef = useRef<Chess>(new Chess());
  const sessionTokenRef = useRef<number>(0);

  const [fen, setFen] = useState<string>(() => chessRef.current.fen());
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialDifficulty);
  const [gameId, setGameId] = useState<string | undefined>(undefined);

  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const [lastMoveSquares, setLastMoveSquares] = useState<{
    from: Square;
    to: Square;
  } | null>(null);

  const [gameStatus, setGameStatus] = useState<GameStatus>('playing');
  const [statusMessage, setStatusMessage] = useState<string>('Your turn — play White');
  const [checkedKingSquare, setCheckedKingSquare] = useState<Square | null>(null);
  const [gameResult, setGameResult] = useState<GameResult | null>(null);

  const [isComputerThinking, setIsComputerThinking] = useState<boolean>(false);
  const [isStartingSession, setIsStartingSession] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] = useState<BackendHealthState>('checking');
  const [backendEngineLabel, setBackendEngineLabel] = useState<string>('Stockfish');

  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);

  const [whiteTimeSeconds, setWhiteTimeSeconds] = useState<number>(INITIAL_CLOCK_SECONDS);
  const [blackTimeSeconds, setBlackTimeSeconds] = useState<number>(INITIAL_CLOCK_SECONDS);

  const isGameOver = gameResult !== null;

  const capturedSummary = useMemo(() => getCapturedPiecesFromFen(fen), [fen]);

  const verifyBackendHealth = useCallback(async () => {
    setBackendHealth('checking');
    try {
      const health = await checkHealth();
      setBackendHealth('online');
      if (health.engine) {
        setBackendEngineLabel(health.engine);
      }
    } catch {
      setBackendHealth('offline');
    }
  }, []);

  const syncStartSession = useCallback(async (targetDifficulty: DifficultyLevel) => {
    setIsStartingSession(true);
    try {
      const response = await startGameApi({
        difficulty: targetDifficulty,
        player_color: 'w',
      });
      setBackendHealth('online');
      if (response.game_id) {
        setGameId(response.game_id);
      }
    } catch {
      // Backend might be offline while user inspects board; move calls will report full details.
      setBackendHealth('offline');
    } finally {
      setIsStartingSession(false);
    }
  }, []);

  useEffect(() => {
    void verifyBackendHealth();
    void syncStartSession(initialDifficulty);
    // Run once on Game Page mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live chess clock countdown once the first move has been played
  useEffect(() => {
    if (isGameOver || moves.length === 0) {
      return undefined;
    }

    const activeTurn = chessRef.current.turn();
    const intervalId = window.setInterval(() => {
      if (activeTurn === 'w') {
        setWhiteTimeSeconds((prev) => {
          if (prev <= 1) {
            window.clearInterval(intervalId);
            setGameStatus('timeout');
            setStatusMessage('White flagged on time');
            setGameResult({
              winner: 'computer',
              reason: 'Time expired — Stockfish wins on clock',
              status: 'timeout',
              finalFen: chessRef.current.fen(),
              totalMoves: Math.ceil(moves.length / 2),
            });
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTimeSeconds((prev) => {
          if (prev <= 1) {
            window.clearInterval(intervalId);
            setGameStatus('timeout');
            setStatusMessage('Black flagged on time');
            setGameResult({
              winner: 'human',
              reason: 'Time expired — You win on clock!',
              status: 'timeout',
              finalFen: chessRef.current.fen(),
              totalMoves: Math.ceil(moves.length / 2),
            });
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isGameOver, moves.length, fen]);

  const finalizePositionEvaluation = useCallback(
    (chess: Chess, updatedMoves: MoveRecord[]) => {
      const evaluation = evaluateChessPosition(chess);
      setGameStatus(evaluation.status);
      setStatusMessage(evaluation.reason);
      setCheckedKingSquare(evaluation.checkedKingSquare);

      if (evaluation.isGameOver) {
        let winner: GameResult['winner'] = 'draw';
        if (evaluation.status === 'checkmate') {
          // If it's White's turn in checkmate, Black (computer) delivered checkmate.
          winner = chess.turn() === 'w' ? 'computer' : 'human';
        }

        setGameResult({
          winner,
          reason: evaluation.reason,
          status: evaluation.status,
          finalFen: chess.fen(),
          totalMoves: Math.ceil(updatedMoves.length / 2),
        });
      }

      return evaluation.isGameOver;
    },
    []
  );

  const fetchAndApplyComputerMove = useCallback(
    async (
      currentFen: string,
      currentMoves: MoveRecord[],
      activeToken: number,
      targetDifficulty: DifficultyLevel
    ) => {
      setIsComputerThinking(true);
      setApiError(null);
      setStatusMessage('Stockfish is calculating...');

      try {
        const response = await requestComputerMove({
          fen: currentFen,
          difficulty: targetDifficulty,
          game_id: gameId,
        });

        // Ignore stale response if game was restarted/resigned/undone while waiting
        if (sessionTokenRef.current !== activeToken) {
          return;
        }

        setBackendHealth('online');

        const parsed = parseUciMove(response.move);
        if (!parsed) {
          throw new ChessApiError(
            `Backend returned unrecognized UCI move "${response.move}".`
          );
        }

        const chess = chessRef.current;
        const applied = chess.move({
          from: parsed.from,
          to: parsed.to,
          promotion: parsed.promotion ?? 'q',
        });

        if (!applied) {
          throw new ChessApiError(
            `Backend move "${response.move}" is illegal for the current position.`
          );
        }

        const newFen = chess.fen();
        const computerRecord: MoveRecord = {
          ply: currentMoves.length + 1,
          moveNumber: Math.floor(currentMoves.length / 2) + 1,
          color: applied.color,
          san: applied.san,
          from: applied.from,
          to: applied.to,
          promotion: applied.promotion,
          fenAfter: newFen,
          captured: applied.captured,
        };

        const nextMoves = [...currentMoves, computerRecord];
        setFen(newFen);
        setMoves(nextMoves);
        setLastMoveSquares({ from: applied.from, to: applied.to });

        const ended = finalizePositionEvaluation(chess, nextMoves);
        if (!ended && !chess.inCheck()) {
          setStatusMessage('Your turn — play White');
        }
      } catch (error) {
        if (sessionTokenRef.current !== activeToken) {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to communicate with Stockfish backend.';
        setApiError(message);
        if (error instanceof ChessApiError && error.isNetworkError) {
          setBackendHealth('offline');
        }
        setStatusMessage('Waiting for engine response — retry or undo');
      } finally {
        if (sessionTokenRef.current === activeToken) {
          setIsComputerThinking(false);
        }
      }
    },
    [finalizePositionEvaluation, gameId]
  );

  const commitHumanMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol): boolean => {
      if (isGameOver || isComputerThinking) {
        return false;
      }

      const chess = chessRef.current;
      if (chess.turn() !== 'w') {
        return false;
      }

      try {
        const applied = chess.move({
          from,
          to,
          promotion,
        });

        if (!applied) {
          return false;
        }

        const newFen = chess.fen();
        const humanRecord: MoveRecord = {
          ply: moves.length + 1,
          moveNumber: Math.floor(moves.length / 2) + 1,
          color: applied.color,
          san: applied.san,
          from: applied.from,
          to: applied.to,
          promotion: applied.promotion,
          fenAfter: newFen,
          captured: applied.captured,
        };

        const nextMoves = [...moves, humanRecord];
        setFen(newFen);
        setMoves(nextMoves);
        setLastMoveSquares({ from: applied.from, to: applied.to });
        setApiError(null);

        const ended = finalizePositionEvaluation(chess, nextMoves);
        if (!ended) {
          const activeToken = sessionTokenRef.current;
          void fetchAndApplyComputerMove(newFen, nextMoves, activeToken, difficulty);
        }

        return true;
      } catch {
        return false;
      }
    },
    [
      difficulty,
      fetchAndApplyComputerMove,
      finalizePositionEvaluation,
      isComputerThinking,
      isGameOver,
      moves,
    ]
  );

  /**
   * Checks if a human move is a pawn promotion; if so, opens the promotion picker
   * instead of guessing Queen immediately.
   */
  const attemptHumanMove = useCallback(
    (from: Square, to: Square): 'moved' | 'promotion' | 'illegal' => {
      if (isGameOver || isComputerThinking) {
        return 'illegal';
      }

      const chess = chessRef.current;
      if (chess.turn() !== 'w') {
        return 'illegal';
      }

      const legalMoves = chess.moves({ square: from, verbose: true });
      const matchingMoves = legalMoves.filter((m) => m.to === to);

      if (matchingMoves.length === 0) {
        return 'illegal';
      }

      const requiresPromotion = matchingMoves.some((m) => Boolean(m.promotion));
      if (requiresPromotion) {
        setPendingPromotion({ from, to });
        return 'promotion';
      }

      const success = commitHumanMove(from, to);
      return success ? 'moved' : 'illegal';
    },
    [commitHumanMove, isComputerThinking, isGameOver]
  );

  const confirmPromotion = useCallback(
    (piece: Exclude<PieceSymbol, 'k' | 'p'>) => {
      if (!pendingPromotion) return;
      const { from, to } = pendingPromotion;
      setPendingPromotion(null);
      commitHumanMove(from, to, piece);
    },
    [commitHumanMove, pendingPromotion]
  );

  const cancelPromotion = useCallback(() => {
    setPendingPromotion(null);
  }, []);

  const retryComputerMove = useCallback(() => {
    if (isGameOver || isComputerThinking) return;
    if (chessRef.current.turn() !== 'b') return;

    const activeToken = sessionTokenRef.current;
    void fetchAndApplyComputerMove(
      chessRef.current.fen(),
      moves,
      activeToken,
      difficulty
    );
  }, [difficulty, fetchAndApplyComputerMove, isComputerThinking, isGameOver, moves]);

  const undoLastTurn = useCallback(() => {
    if (isComputerThinking || moves.length === 0) {
      return;
    }

    sessionTokenRef.current += 1;

    const chess = chessRef.current;
    // If it's currently Black's turn (e.g. engine errored or human won), undo 1 ply.
    // If it's White's turn, undo Black's reply + White's move (2 plies) so human can replay.
    const pliesToUndo = chess.turn() === 'b' ? 1 : Math.min(2, moves.length);

    for (let i = 0; i < pliesToUndo; i += 1) {
      chess.undo();
    }

    const updatedMoves = moves.slice(0, moves.length - pliesToUndo);
    const prevMove = updatedMoves[updatedMoves.length - 1];

    setMoves(updatedMoves);
    setFen(chess.fen());
    setLastMoveSquares(prevMove ? { from: prevMove.from, to: prevMove.to } : null);
    setGameResult(null);
    setApiError(null);
    setPendingPromotion(null);

    const evaluation = evaluateChessPosition(chess);
    setGameStatus(evaluation.status);
    setCheckedKingSquare(evaluation.checkedKingSquare);
    setStatusMessage(
      evaluation.status === 'check' ? evaluation.reason : 'Your turn — play White'
    );
  }, [isComputerThinking, moves]);

  const restartMatch = useCallback(
    async (overrideDifficulty?: DifficultyLevel) => {
      const nextDifficulty = overrideDifficulty ?? difficulty;
      sessionTokenRef.current += 1;

      const freshChess = new Chess();
      chessRef.current = freshChess;

      setFen(freshChess.fen());
      setMoves([]);
      setLastMoveSquares(null);
      setGameStatus('playing');
      setStatusMessage('Your turn — play White');
      setCheckedKingSquare(null);
      setGameResult(null);
      setIsComputerThinking(false);
      setApiError(null);
      setPendingPromotion(null);
      setWhiteTimeSeconds(INITIAL_CLOCK_SECONDS);
      setBlackTimeSeconds(INITIAL_CLOCK_SECONDS);

      if (overrideDifficulty) {
        setDifficulty(overrideDifficulty);
      }

      try {
        const res = await restartGameApi({
          difficulty: nextDifficulty,
          game_id: gameId,
        });
        setBackendHealth('online');
        if (res.game_id) {
          setGameId(res.game_id);
        }
      } catch {
        setBackendHealth('offline');
      }
    },
    [difficulty, gameId]
  );

  const resignMatch = useCallback(() => {
    if (isGameOver) return;

    sessionTokenRef.current += 1;
    setIsComputerThinking(false);
    setPendingPromotion(null);
    setGameStatus('resigned');
    setStatusMessage('You resigned — Stockfish wins');
    setGameResult({
      winner: 'computer',
      reason: 'You resigned the match',
      status: 'resigned',
      finalFen: chessRef.current.fen(),
      totalMoves: Math.ceil(moves.length / 2),
    });
  }, [isGameOver, moves.length]);

  const getLegalTargetsForSquare = useCallback((square: Square): Square[] => {
    const chess = chessRef.current;
    if (chess.turn() !== 'w') return [];
    const legal = chess.moves({ square, verbose: true });
    return legal.map((move) => move.to);
  }, []);

  const canUndo = !isComputerThinking && moves.length > 0 && !isGameOver;
  const isWaitingEngineRetry =
    !isComputerThinking && !isGameOver && chessRef.current.turn() === 'b';

  return {
    fen,
    difficulty,
    setDifficulty,
    moves,
    lastMoveSquares,
    gameStatus,
    statusMessage,
    checkedKingSquare,
    gameResult,
    isGameOver,
    isComputerThinking,
    isStartingSession,
    isWaitingEngineRetry,
    apiError,
    backendHealth,
    backendEngineLabel,
    pendingPromotion,
    whiteTimeSeconds,
    blackTimeSeconds,
    capturedSummary,
    canUndo,
    attemptHumanMove,
    confirmPromotion,
    cancelPromotion,
    retryComputerMove,
    undoLastTurn,
    restartMatch,
    resignMatch,
    verifyBackendHealth,
    getLegalTargetsForSquare,
  };
}

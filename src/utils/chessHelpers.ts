import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import type {
  CapturedPiecesSummary,
  DifficultyOption,
  GameStatus,
  MovePair,
  MoveRecord,
} from '../types/chess';

export const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Easy',
    tagline: 'Casual pace for warm-up and fundamentals',
    badge: 'LVL 1',
  },
  {
    id: 'medium',
    label: 'Medium',
    tagline: 'Solid club-level tactics and structure',
    badge: 'LVL 2',
  },
  {
    id: 'hard',
    label: 'Hard',
    tagline: 'Sharp tactical calculation and endgame pressure',
    badge: 'LVL 3',
  },
  {
    id: 'expert',
    label: 'Expert',
    tagline: 'Deep Stockfish search with ruthless precision',
    badge: 'LVL 4',
  },
  {
    id: 'maximum',
    label: 'Maximum',
    tagline: 'Full-strength engine — zero mercy',
    badge: 'MAX',
  },
];

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const STARTING_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const DISPLAY_ORDER: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];

/**
 * Computes captured pieces and material advantage directly from the current board FEN
 * using chess.js so it stays accurate across promotions, undo, and backend sync.
 */
export function getCapturedPiecesFromFen(fen: string): CapturedPiecesSummary {
  const chess = new Chess(fen);
  const board = chess.board();

  const onBoard: Record<Color, Record<Exclude<PieceSymbol, 'k'>, number>> = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    b: { q: 0, r: 0, b: 0, n: 0, p: 0 },
  };

  for (const row of board) {
    for (const square of row) {
      if (square && square.type !== 'k') {
        onBoard[square.color][square.type] += 1;
      }
    }
  }

  const byWhite: PieceSymbol[] = [];
  const byBlack: PieceSymbol[] = [];

  for (const pieceType of DISPLAY_ORDER) {
    const missingBlack = Math.max(0, STARTING_COUNTS[pieceType] - onBoard.b[pieceType]);
    for (let i = 0; i < missingBlack; i += 1) {
      byWhite.push(pieceType);
    }

    const missingWhite = Math.max(0, STARTING_COUNTS[pieceType] - onBoard.w[pieceType]);
    for (let i = 0; i < missingWhite; i += 1) {
      byBlack.push(pieceType);
    }
  }

  let whiteMaterial = 0;
  let blackMaterial = 0;
  for (const pieceType of DISPLAY_ORDER) {
    whiteMaterial += onBoard.w[pieceType] * PIECE_VALUES[pieceType];
    blackMaterial += onBoard.b[pieceType] * PIECE_VALUES[pieceType];
  }

  return {
    byWhite,
    byBlack,
    materialAdvantage: whiteMaterial - blackMaterial,
  };
}

/**
 * Parses a UCI move string (e.g. "e7e5" or "e7e8q") into chess.js move coordinates.
 */
export function parseUciMove(uci: string): {
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
} | null {
  const cleaned = uci.trim().toLowerCase();
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(cleaned)) {
    return null;
  }

  const from = cleaned.slice(0, 2) as Square;
  const to = cleaned.slice(2, 4) as Square;
  const promotion = cleaned.length === 5 ? (cleaned[4] as PieceSymbol) : undefined;

  return { from, to, promotion };
}

/**
 * Pairs flat MoveRecord entries into standard chess scorecard rows (1. White Black).
 */
export function groupMovesIntoPairs(moves: MoveRecord[]): MovePair[] {
  const pairs: MovePair[] = [];

  for (const move of moves) {
    if (move.color === 'w') {
      pairs.push({
        moveNumber: move.moveNumber,
        white: move,
      });
    } else {
      const lastPair = pairs[pairs.length - 1];
      if (lastPair && lastPair.moveNumber === move.moveNumber && !lastPair.black) {
        lastPair.black = move;
      } else {
        pairs.push({
          moveNumber: move.moveNumber,
          black: move,
        });
      }
    }
  }

  return pairs;
}

/**
 * Derives high-level game status and descriptive reason from a chess.js instance.
 */
export function evaluateChessPosition(chess: Chess): {
  status: GameStatus;
  reason: string;
  isGameOver: boolean;
  checkedKingSquare: Square | null;
} {
  let checkedKingSquare: Square | null = null;

  if (chess.inCheck()) {
    const turn = chess.turn();
    const board = chess.board();
    for (const row of board) {
      for (const cell of row) {
        if (cell && cell.type === 'k' && cell.color === turn) {
          checkedKingSquare = cell.square;
        }
      }
    }
  }

  if (chess.isCheckmate()) {
    const winnerLabel = chess.turn() === 'w' ? 'Black' : 'White';
    return {
      status: 'checkmate',
      reason: `Checkmate — ${winnerLabel} wins`,
      isGameOver: true,
      checkedKingSquare,
    };
  }

  if (chess.isStalemate()) {
    return {
      status: 'stalemate',
      reason: 'Draw by stalemate',
      isGameOver: true,
      checkedKingSquare: null,
    };
  }

  if (chess.isInsufficientMaterial()) {
    return {
      status: 'draw',
      reason: 'Draw by insufficient material',
      isGameOver: true,
      checkedKingSquare: null,
    };
  }

  if (chess.isThreefoldRepetition()) {
    return {
      status: 'draw',
      reason: 'Draw by threefold repetition',
      isGameOver: true,
      checkedKingSquare: null,
    };
  }

  if (chess.isDraw()) {
    return {
      status: 'draw',
      reason: 'Draw by 50-move rule',
      isGameOver: true,
      checkedKingSquare: null,
    };
  }

  if (chess.inCheck()) {
    const sideInCheck = chess.turn() === 'w' ? 'White' : 'Black';
    return {
      status: 'check',
      reason: `${sideInCheck} is in check`,
      isGameOver: false,
      checkedKingSquare,
    };
  }

  return {
    status: 'playing',
    reason: chess.turn() === 'w' ? 'White to move' : 'Black to move',
    isGameOver: false,
    checkedKingSquare: null,
  };
}

/**
 * Formats seconds as MM:SS for the player clock display.
 */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export const PIECE_UNICODE: Record<Color, Record<PieceSymbol, string>> = {
  w: {
    k: '♔',
    q: '♕',
    r: '♖',
    b: '♗',
    n: '♘',
    p: '♙',
  },
  b: {
    k: '♚',
    q: '♛',
    r: '♜',
    b: '♝',
    n: '♞',
    p: '♟',
  },
};

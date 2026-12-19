import type { Color, PieceSymbol, Square } from 'chess.js';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert' | 'maximum';

export type GameStatus =
  | 'idle'
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'draw'
  | 'resigned'
  | 'timeout';

export type GameWinner = 'human' | 'computer' | 'draw' | null;

export type BackendHealthState = 'checking' | 'online' | 'degraded' | 'offline';

export interface DifficultyOption {
  id: DifficultyLevel;
  label: string;
  tagline: string;
  badge: string;
}

export interface MoveRecord {
  ply: number;
  moveNumber: number;
  color: Color;
  san: string;
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
  fenAfter: string;
  captured?: PieceSymbol;
}

export interface MovePair {
  moveNumber: number;
  white?: MoveRecord;
  black?: MoveRecord;
}

export interface CapturedPiecesSummary {
  /** Pieces captured BY White (black pieces removed from board) */
  byWhite: PieceSymbol[];
  /** Pieces captured BY Black (white pieces removed from board) */
  byBlack: PieceSymbol[];
  /** Positive = White leads in material; Negative = Black leads */
  materialAdvantage: number;
}

export interface GameResult {
  winner: GameWinner;
  reason: string;
  status: GameStatus;
  finalFen: string;
  totalMoves: number;
}

/* -------------------------------------------------------------------------- */
/* Backend API Contract Types (FastAPI + Stockfish)                           */
/* -------------------------------------------------------------------------- */

export type BackendTurnColor = 'white' | 'black';

export interface StartGameRequest {
  difficulty: DifficultyLevel;
  player_color?: BackendTurnColor;
}

export interface StartGameResponse {
  fen: string;
  computer_move: string | null;
  status: 'playing' | 'checkmate' | 'stalemate' | 'draw';
  turn: BackendTurnColor;
  is_check: boolean;
  winner: BackendTurnColor | null;
  termination: string | null;
}

export interface MoveApiRequest {
  /** Board FEN immediately BEFORE the human move is applied */
  fen: string;
  /** Human move in 4- or 5-char UCI notation, e.g. "e2e4" or "e7e8q" */
  move: string;
  difficulty: DifficultyLevel;
}

export interface MoveApiResponse {
  human_move: string;
  computer_move: string | null;
  fen: string;
  status: 'playing' | 'checkmate' | 'stalemate' | 'draw';
  turn: BackendTurnColor;
  is_check: boolean;
  winner: BackendTurnColor | null;
  termination: string | null;
}

export type RestartGameRequest = StartGameRequest;
export type RestartGameResponse = StartGameResponse;

export interface HealthApiResponse {
  status: 'ok' | 'degraded';
  engine_available: boolean;
  engine_name: string | null;
}

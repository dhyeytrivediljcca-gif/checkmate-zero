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

export type BackendHealthState = 'checking' | 'online' | 'offline';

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

export interface StartGameRequest {
  difficulty: DifficultyLevel;
  player_color?: 'w' | 'b';
}

export interface StartGameResponse {
  game_id?: string;
  fen?: string;
  status?: string;
  difficulty?: DifficultyLevel;
}

export interface MoveApiRequest {
  fen: string;
  difficulty: DifficultyLevel;
  game_id?: string;
}

export interface MoveApiResponse {
  /** UCI move string from Stockfish, e.g. "e7e5" or "e7e8q" */
  move: string;
  fen: string;
  status: string;
}

export interface RestartGameRequest {
  difficulty: DifficultyLevel;
  game_id?: string;
}

export interface RestartGameResponse {
  game_id?: string;
  fen?: string;
  status?: string;
}

export interface HealthApiResponse {
  status: string;
  engine?: string;
}

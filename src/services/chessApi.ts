import axios, { AxiosError } from 'axios';
import type {
  HealthApiResponse,
  MoveApiRequest,
  MoveApiResponse,
  RestartGameRequest,
  RestartGameResponse,
  StartGameRequest,
  StartGameResponse,
} from '../types/chess';

/**
 * Configurable FastAPI backend URL.
 * Override in `.env` using VITE_API_BASE_URL=http://localhost:8000
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.toString().trim() || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export class ChessApiError extends Error {
  public readonly statusCode?: number;
  public readonly isNetworkError: boolean;

  constructor(message: string, statusCode?: number, isNetworkError = false) {
    super(message);
    this.name = 'ChessApiError';
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
  }
}

function normalizeApiError(error: unknown, fallbackMessage: string): ChessApiError {
  if (error instanceof ChessApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ detail?: string; message?: string }>;
    const statusCode = axiosError.response?.status;

    if (axiosError.code === 'ECONNABORTED') {
      return new ChessApiError(
        'Engine request timed out. Stockfish took too long to respond.',
        statusCode,
        true
      );
    }

    if (!axiosError.response) {
      return new ChessApiError(
        `Unable to reach CHECKMATE ZERO backend at ${API_BASE_URL}. Make sure the FastAPI server is running.`,
        undefined,
        true
      );
    }

    const serverMessage =
      axiosError.response.data?.detail || axiosError.response.data?.message;

    return new ChessApiError(
      serverMessage || `${fallbackMessage} (HTTP ${statusCode})`,
      statusCode,
      false
    );
  }

  if (error instanceof Error) {
    return new ChessApiError(error.message);
  }

  return new ChessApiError(fallbackMessage);
}

/**
 * Checks whether the Python FastAPI + Stockfish backend is reachable.
 * Proposed endpoint: GET /api/v1/health
 */
export async function checkHealth(): Promise<HealthApiResponse> {
  try {
    const { data } = await apiClient.get<HealthApiResponse>('/api/v1/health');
    if (!data || typeof data.status !== 'string') {
      throw new ChessApiError('Invalid health response received from backend.');
    }
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Health check failed');
  }
}

/**
 * Starts a new game session on the backend.
 * Proposed endpoint: POST /api/v1/game/start
 */
export async function startGame(
  payload: StartGameRequest
): Promise<StartGameResponse> {
  try {
    const { data } = await apiClient.post<StartGameResponse>(
      '/api/v1/game/start',
      payload
    );
    if (!data || typeof data !== 'object') {
      throw new ChessApiError('Invalid start game response received from backend.');
    }
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Failed to start game on backend');
  }
}

/**
 * Sends the current board FEN and selected difficulty to get Stockfish's next move.
 * Proposed endpoint: POST /api/v1/game/move
 */
export async function requestComputerMove(
  payload: MoveApiRequest
): Promise<MoveApiResponse> {
  try {
    const { data } = await apiClient.post<MoveApiResponse>(
      '/api/v1/game/move',
      payload
    );

    if (
      !data ||
      typeof data.move !== 'string' ||
      typeof data.fen !== 'string' ||
      typeof data.status !== 'string'
    ) {
      throw new ChessApiError(
        'Invalid move response format from backend. Expected { move, fen, status }.'
      );
    }

    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Failed to retrieve computer move');
  }
}

/**
 * Notifies the backend to reset or restart the current game.
 * Proposed endpoint: POST /api/v1/game/restart
 */
export async function restartGame(
  payload: RestartGameRequest
): Promise<RestartGameResponse> {
  try {
    const { data } = await apiClient.post<RestartGameResponse>(
      '/api/v1/game/restart',
      payload
    );
    if (!data || typeof data !== 'object') {
      throw new ChessApiError('Invalid restart response received from backend.');
    }
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Failed to restart game on backend');
  }
}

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
 * Override in `.env` using VITE_API_BASE_URL=http://127.0.0.1:8000
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.toString().trim() || 'http://127.0.0.1:8000';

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
    const axiosError = error as AxiosError<{ detail?: string | Array<{ msg?: string }>; message?: string }>;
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

    const detail = axiosError.response.data?.detail;
    const serverMessage =
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail) && detail[0]?.msg
          ? detail[0].msg
          : axiosError.response.data?.message;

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
 * Checks whether the Python FastAPI + Stockfish backend is reachable and ready.
 * Endpoint: GET /api/v1/health
 */
export async function checkHealth(): Promise<HealthApiResponse> {
  try {
    const { data } = await apiClient.get<HealthApiResponse>('/api/v1/health');
    if (
      !data ||
      typeof data.status !== 'string' ||
      typeof data.engine_available !== 'boolean'
    ) {
      throw new ChessApiError('Invalid health response received from backend.');
    }
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Health check failed');
  }
}

/**
 * Starts a new stateless game session on the backend.
 * Endpoint: POST /api/v1/game/start
 */
export async function startGame(
  payload: StartGameRequest
): Promise<StartGameResponse> {
  try {
    const { data } = await apiClient.post<StartGameResponse>(
      '/api/v1/game/start',
      payload
    );
    if (!data || typeof data.fen !== 'string') {
      throw new ChessApiError('Invalid start game response received from backend.');
    }
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Failed to start game on backend');
  }
}

/**
 * Submits the human move (UCI) + pre-move FEN and selected difficulty to get Stockfish's reply.
 * Endpoint: POST /api/v1/game/move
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
      typeof data.human_move !== 'string' ||
      typeof data.fen !== 'string' ||
      typeof data.status !== 'string'
    ) {
      throw new ChessApiError(
        'Invalid move response format from backend. Expected MoveResponse schema.'
      );
    }

    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Failed to retrieve computer move');
  }
}

/**
 * Requests a fresh starting position from the backend.
 * Endpoint: POST /api/v1/game/restart
 */
export async function restartGame(
  payload: RestartGameRequest
): Promise<RestartGameResponse> {
  try {
    const { data } = await apiClient.post<RestartGameResponse>(
      '/api/v1/game/restart',
      payload
    );
    if (!data || typeof data.fen !== 'string') {
      throw new ChessApiError('Invalid restart response received from backend.');
    }
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Failed to restart game on backend');
  }
}

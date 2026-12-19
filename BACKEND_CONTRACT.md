# CHECKMATE ZERO — Frontend ↔ Backend API Contract (Proposed MVP)

This document describes the proposed REST API contract consumed by [`src/services/chessApi.ts`](./src/services/chessApi.ts). Coordinate with the FastAPI + Stockfish backend developer (Shivam) before finalizing schemas.

## Base URL Configuration

Configured in `.env` via Vite:

```env
VITE_API_BASE_URL=http://localhost:8000
```

> Note: Ensure FastAPI enables CORS (`CORSMiddleware`) for the frontend dev origin (typically `http://localhost:5173`).

---

## Proposed Endpoints

### 1. Health Check
`GET /api/v1/health`

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "engine": "Stockfish 17"
}
```

### 2. Start Game Session
`POST /api/v1/game/start`

**Request Body:**
```json
{
  "difficulty": "expert",
  "player_color": "w"
}
```

**Response (`200 OK`):**
```json
{
  "game_id": "optional-session-uuid",
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "status": "playing",
  "difficulty": "expert"
}
```

### 3. Request Computer Move
`POST /api/v1/game/move`

**Request Body:**
```json
{
  "fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
  "difficulty": "expert",
  "game_id": "optional-session-uuid"
}
```

- `difficulty` values sent by frontend: `"easy" | "medium" | "hard" | "expert" | "maximum"`

**Response (`200 OK`):**
```json
{
  "move": "e7e5",
  "fen": "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
  "status": "playing"
}
```

- `move` must be a valid UCI string (`from` + `to` + optional promotion piece, e.g. `"e7e5"` or `"e7e8q"`).
- The frontend validates `move` locally via `chess.js` before updating the board.

### 4. Restart Game
`POST /api/v1/game/restart`

**Request Body:**
```json
{
  "difficulty": "expert",
  "game_id": "optional-session-uuid"
}
```

**Response (`200 OK`):**
```json
{
  "game_id": "optional-session-uuid",
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "status": "playing"
}
```

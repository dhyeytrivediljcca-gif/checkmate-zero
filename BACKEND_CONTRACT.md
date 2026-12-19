# CHECKMATE ZERO — Integrated Frontend ↔ Backend API Contract

This document reflects the live, aligned REST API contract between [`src/services/chessApi.ts`](./src/services/chessApi.ts) and the FastAPI + Stockfish backend in [`backend/app/api/routes/`](./backend/app/api/routes/).

## Base URL Configuration

Configured in `.env` via Vite:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

FastAPI CORS allows `FRONTEND_ORIGIN` (default `http://localhost:5173`).

---

## Live Endpoints

### 1. Health Check
`GET /api/v1/health`

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "engine_available": true,
  "engine_name": "Stockfish 17"
}
```

### 2. Start Game Session
`POST /api/v1/game/start`

**Request Body:**
```json
{
  "difficulty": "expert",
  "player_color": "white"
}
```

**Response (`200 OK`):**
```json
{
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "computer_move": null,
  "status": "playing",
  "turn": "white",
  "is_check": false,
  "winner": null,
  "termination": null
}
```

### 3. Play Human Move & Get Computer Reply
`POST /api/v1/game/move`

**Request Body** (`fen` is the board **before** the human move, `move` is UCI notation):
```json
{
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "move": "e2e4",
  "difficulty": "expert"
}
```

- `difficulty`: `"easy" | "medium" | "hard" | "expert" | "maximum"`

**Response (`200 OK`):**
```json
{
  "human_move": "e2e4",
  "computer_move": "e7e5",
  "fen": "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
  "status": "playing",
  "turn": "white",
  "is_check": false,
  "winner": null,
  "termination": null
}
```

### 4. Restart Game
`POST /api/v1/game/restart`

Accepts the same body as `/api/v1/game/start` and returns a fresh starting position.

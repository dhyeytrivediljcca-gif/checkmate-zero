# CHECKMATE ZERO — Backend API

FastAPI + `python-chess` + Stockfish backend for **CHECKMATE ZERO**, built for a stateless Human vs. Computer React frontend.

---

## 1. Architecture Overview

```text
backend/
  app/
    main.py                  # FastAPI entry point, CORS, lifespan, error handler
    api/routes/
      health.py              # GET /api/v1/health
      game.py                # POST /api/v1/game/{start,move,restart}
    chess/
      board_manager.py       # Strict FEN parsing/validation & game-over detection
      move_validator.py      # UCI move validation & legal-move enforcement
    engine/
      stockfish_manager.py   # Thread-safe Stockfish UCI subprocess manager
      difficulty.py          # 5 difficulty tiers (easy -> maximum)
    schemas/
      game.py                # Pydantic request/response contracts
    core/
      config.py              # Environment configuration (.env)
  requirements.txt
  .env.example
  README.md
```

### Key Design Choices
- **Stateless FEN-based requests**: Every request validates the incoming FEN into an isolated `chess.Board` instance (`board.is_valid()`). There is no shared global board state, so concurrent players/tabs never collide.
- **Thread-safe Stockfish lifecycle**: A single persistent Stockfish process is managed via `python-chess`'s `SimpleEngine` behind a `threading.Lock`, with timeout protection and automatic single-retry recovery if the engine process terminates unexpectedly.
- **Strict safety boundaries**: Never exposes `STOCKFISH_PATH` or raw tracebacks in HTTP responses, never accepts arbitrary UCI commands from clients, and verifies that every Stockfish move is in `board.legal_moves`.

---

## 2. Stockfish Installation (Linux & Windows)

Do not assume Stockfish is pre-installed. Install the official Stockfish binary for your OS and set `STOCKFISH_PATH` in `backend/.env`.

### Linux
- **Arch / Omarchy**:
  ```bash
  sudo pacman -S stockfish
  which stockfish
  ```
- **Ubuntu / Debian**:
  ```bash
  sudo apt update && sudo apt install -y stockfish
  which stockfish
  ```
- **Manual binary download**: Download the Linux x86_64 archive from [stockfishchess.org/download](https://stockfishchess.org/download/), extract it, mark it executable (`chmod +x stockfish-...`), and point `STOCKFISH_PATH` to the extracted binary.

### Windows
1. Download the official Windows `.zip` from [stockfishchess.org/download](https://stockfishchess.org/download/).
2. Extract it to a stable folder, for example `C:\tools\stockfish\stockfish-windows-x86-64-avx2.exe`.
3. Set `STOCKFISH_PATH` in `backend\.env`:
   ```env
   STOCKFISH_PATH=C:\tools\stockfish\stockfish-windows-x86-64-avx2.exe
   ```

---

## 3. Setup & Running Locally

From the `backend/` directory:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env             # Windows: copy .env.example .env
```

Edit `backend/.env` with your local `STOCKFISH_PATH` (if not on `PATH`), then start the server:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Interactive OpenAPI docs are available at:
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

---

## 4. Difficulty Levels

| Level | Skill Level | Depth Cap | Time Limit | Notes |
| --- | --- | --- | --- | --- |
| `easy` | 2 | 2 | 0.08 s | Fast, casual play |
| `medium` | 8 | 6 | 0.25 s | Balanced intermediate |
| `hard` | 14 | 12 | 0.75 s | Strong tactical play |
| `expert` | 18 | 16 | 1.50 s | Very challenging |
| `maximum` | 20 | 22 | 3.00 s | Strongest practical host settings (`Threads` up to 4, `Hash` 128 MB) |

---

## 5. API Contract & React Frontend Integration Guide

Base URL (local dev): `http://127.0.0.1:8000/api/v1`

### Status & Termination Values
- `status`: `"playing" | "checkmate" | "stalemate" | "draw"`
- `turn`: `"white" | "black"`
- `winner`: `"white" | "black" | null`
- `termination`: `"checkmate" | "stalemate" | "insufficient_material" | "fifty_move_rule" | "repetition" | null`

---

### `GET /api/v1/health`
Check whether the API and Stockfish binary are ready.

**Response (`200 OK`)**:
```json
{
  "status": "ok",
  "engine_available": true,
  "engine_name": "Stockfish 17"
}
```
*(If Stockfish is not configured/installed yet, returns `"status": "degraded"`, `"engine_available": false`.)*

---

### `POST /api/v1/game/start`
Start a new game. Body is optional (defaults to `difficulty: "expert"`, `player_color: "white"`).
If `player_color` is `"black"`, Stockfish plays White's opening move immediately.

**Request**:
```json
{
  "difficulty": "expert",
  "player_color": "white"
}
```

**Response (`200 OK`)**:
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

---

### `POST /api/v1/game/move`
Submit a human move in UCI notation (`e2e4`, `e7e8q` for promotion) along with the current `fen`.

**Request**:
```json
{
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "move": "e2e4",
  "difficulty": "expert"
}
```

**Response (`200 OK`)**:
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
If the human move ends the game (`checkmate`, `stalemate`, or `draw`), `computer_move` is `null` and `fen` reflects the position immediately after the human move.

---

### `POST /api/v1/game/restart`
Stateless reset returning a fresh starting position (accepts the same optional body as `/game/start`).

---

### HTTP Error Codes for Frontend Handling
- `400 Bad Request`: Invalid/illegal FEN, invalid UCI move format, or illegal chess move.
- `409 Conflict`: Move submitted for a game that is already finished.
- `422 Unprocessable Entity`: Missing or malformed JSON fields.
- `503 Service Unavailable`: Stockfish binary missing, unconfigured, or unavailable.
- `504 Gateway Timeout`: Engine calculation exceeded its timeout limit.

### React `fetch` Example
```javascript
const API_BASE = "http://127.0.0.1:8000/api/v1";

export async function sendMove(fen, move, difficulty = "expert") {
  const res = await fetch(`${API_BASE}/game/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fen, move, difficulty }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || "Move request failed");
  }
  return data;
}
```

# CHECKMATE ZERO

A full-stack Human vs. Stockfish chess web application built with a **React + TypeScript + Vite + Tailwind CSS** frontend and a **Python FastAPI + python-chess + Stockfish** backend.

## Project Structure

```text
checkmate-zero/
├── src/                  # React + TypeScript frontend
├── backend/              # Python FastAPI + Stockfish backend
├── BACKEND_CONTRACT.md   # Aligned frontend <-> backend REST contract
├── package.json          # Frontend dependencies & scripts
└── .env.example          # Frontend environment template
```

## Quick Start

### 1. Start the Backend (`backend/`)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Edit backend/.env and set STOCKFISH_PATH to your Stockfish binary
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

See [backend/README.md](./backend/README.md) for Stockfish installation details on Windows and Linux.

### 2. Start the Frontend (repo root)

```powershell
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

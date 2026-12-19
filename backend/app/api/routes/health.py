"""Health check endpoint."""

import asyncio

from fastapi import APIRouter

from app.engine.stockfish_manager import stockfish_manager
from app.schemas.game import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def get_health() -> HealthResponse:
    """Return backend health and Stockfish engine availability."""
    available, engine_name = await asyncio.to_thread(stockfish_manager.health_check)
    return HealthResponse(
        status="ok" if available else "degraded",
        engine_available=available,
        engine_name=engine_name,
    )

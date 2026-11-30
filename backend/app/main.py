from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.routes import auth, battle_ws, board, games, health, rankings, users, visits
from app.core.config import get_settings
from app.core.database import engine


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await engine.dispose()


def create_app() -> FastAPI:
    settings = get_settings()
    # API 문서는 로컬에서만 연다.
    docs_enabled = not settings.is_production

    app = FastAPI(
        title="Dessertgame API",
        version="0.1.0",
        lifespan=lifespan,
        docs_url="/api/docs" if docs_enabled else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if docs_enabled else None,
    )

    # 프론트엔드(Vercel rewrite, 로컬은 Vite 프록시)가 /api/*, /ws/* 를 그대로 넘겨주므로
    # 경로 앞부분을 맞춘다.
    for module in (health, auth, users, games, rankings, visits, board):
        app.include_router(module.router, prefix="/api")
    app.include_router(battle_ws.router)

    return app


app = create_app()

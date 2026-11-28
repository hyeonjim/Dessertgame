from fastapi import APIRouter, Response, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import DbSession
from app.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health(db: DbSession, response: Response) -> HealthResponse:
    """서버와 DB 상태 확인. 외부 모니터링이 주기적으로 호출해 Supabase 일시 정지도 막는다."""
    try:
        await db.execute(text("SELECT 1"))
    except SQLAlchemyError, OSError:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return HealthResponse(status="degraded", database="error")
    return HealthResponse(status="ok", database="ok")

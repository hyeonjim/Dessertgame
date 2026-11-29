"""방문자 수.

- POST /visits   방문 1회 기록 후 오늘·누적 방문 수를 돌려준다. (사이트를 열 때마다 호출)
"""

from datetime import UTC, datetime, timedelta, timezone

from fastapi import APIRouter
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert

from app.api.deps import DbSession
from app.models import DailyVisit
from app.schemas.visit import VisitResponse

router = APIRouter(prefix="/visits", tags=["visits"])

# 한국 시간 기준으로 날짜를 나눈다. (서머타임이 없어서 고정 +9시간이면 충분하다)
KOREA_TIMEZONE = timezone(timedelta(hours=9))


@router.post("", response_model=VisitResponse)
async def record_visit(db: DbSession) -> VisitResponse:
    today = datetime.now(UTC).astimezone(KOREA_TIMEZONE).date()
    # 오늘 줄이 없으면 만들고, 있으면 1을 더한다. (INSERT ... ON CONFLICT DO UPDATE)
    # 동시에 여러 명이 와도 DB가 한 줄씩 처리해 숫자가 빠지지 않는다.
    statement = (
        insert(DailyVisit)
        .values(visit_date=today, count=1)
        .on_conflict_do_update(
            index_elements=[DailyVisit.visit_date],
            set_={"count": DailyVisit.count + 1},
        )
        .returning(DailyVisit.count)
    )
    today_count = (await db.execute(statement)).scalar_one()
    total_count = await db.scalar(select(func.sum(DailyVisit.count)))
    await db.commit()
    return VisitResponse(today=today_count, total=total_count or 0)

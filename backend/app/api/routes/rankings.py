"""전체 기간 랭킹. 최고 점수 내림차순, 동점이면 먼저 달성한 순.
기록(1점 이상)이 있는 사용자만 나온다.
닉네임은 중복될 수 있어, 사용자는 id로 구분한다.

- GET /rankings?limit=100
- GET /rankings/me
"""

from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import func, select

from app.api.deps import CurrentUser, DbSession
from app.models import User
from app.schemas.ranking import RankingEntry

router = APIRouter(prefix="/rankings", tags=["rankings"])

ranked_users = (
    select(
        func.rank().over(order_by=(User.best_score.desc(), User.best_score_at.asc())).label("rank"),
        User.id.label("user_id"),
        User.nickname,
        User.best_score,
        User.best_score_at,
    )
    .where(User.best_score > 0)
    .subquery()
)


@router.get("")
async def read_rankings(
    db: DbSession, limit: Annotated[int, Query(ge=1, le=100)] = 100
) -> list[RankingEntry]:
    rows = await db.execute(select(ranked_users).order_by(ranked_users.c.rank).limit(limit))
    return [RankingEntry.model_validate(row) for row in rows]


@router.get("/me")
async def read_my_ranking(user: CurrentUser, db: DbSession) -> RankingEntry | None:
    row = (
        await db.execute(select(ranked_users).where(ranked_users.c.user_id == user.id))
    ).one_or_none()
    return RankingEntry.model_validate(row) if row else None

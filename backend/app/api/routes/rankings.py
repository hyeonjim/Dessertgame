"""전체 기간 랭킹. 최고 점수 내림차순, 동점이면 먼저 달성한 순.
기록(1점 이상)이 있는 사용자만 나온다.
닉네임이 같으면 같은 사람으로 보고 가장 좋은 기록 하나만 보여 준다. (랭킹에서만)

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

records = (
    select(
        User.id.label("user_id"),
        User.nickname,
        User.provider,
        User.best_score,
        User.best_score_at,
        func.row_number()
        .over(
            partition_by=User.nickname, order_by=(User.best_score.desc(), User.best_score_at.asc())
        )
        .label("nickname_order"),
    )
    .where(User.best_score > 0)
    .subquery()
)

# 닉네임마다 가장 좋은 기록 하나만 남기고 순위를 매긴다.
ranked_users = (
    select(
        func.rank()
        .over(order_by=(records.c.best_score.desc(), records.c.best_score_at.asc()))
        .label("rank"),
        records.c.user_id,
        records.c.nickname,
        records.c.provider,
        records.c.best_score,
        records.c.best_score_at,
    )
    .where(records.c.nickname_order == 1)
    .subquery()
)


@router.get("", response_model=list[RankingEntry], response_model_by_alias=True)
async def read_rankings(
    db: DbSession, limit: Annotated[int, Query(ge=1, le=100)] = 100
) -> list[RankingEntry]:
    rows = await db.execute(select(ranked_users).order_by(ranked_users.c.rank).limit(limit))
    return [RankingEntry.model_validate(row, from_attributes=True) for row in rows]


@router.get("/me", response_model=RankingEntry | None, response_model_by_alias=True)
async def read_my_ranking(user: CurrentUser, db: DbSession) -> RankingEntry | None:
    row = (
        await db.execute(select(ranked_users).where(ranked_users.c.nickname == user.nickname))
    ).one_or_none()
    return RankingEntry.model_validate(row, from_attributes=True) if row else None

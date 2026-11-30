"""싱글 플레이 기록.

- POST /games               게임 시작 (서버가 시작 시각 기록)
- POST /games/{id}/finish   게임 종료, 점수 제출. 최고 점수를 넘으면 랭킹에 반영한다.
"""

import uuid

from fastapi import APIRouter, BackgroundTasks, HTTPException, status
from sqlalchemy import func, select

from app.api.deps import CurrentUser, DbSession
from app.api.routes.ranking_ws import broadcast_ranking_notice
from app.api.routes.rankings import ranked_users
from app.models import GameSession
from app.schemas.game import GameFinishRequest, GameStartResponse
from app.schemas.ranking import RankingLeader, RankingNotice

router = APIRouter(prefix="/games", tags=["games"])

# 이 등수 안에 새로 오르면 모두에게 알림창을 띄운다.
LEADER_RANK_LIMIT = 3


@router.post("")
async def start_game(user: CurrentUser, db: DbSession) -> GameStartResponse:
    game = GameSession(user_id=user.id)
    db.add(game)
    await db.commit()
    return GameStartResponse(game_id=game.id)


@router.post("/{game_id}/finish", status_code=status.HTTP_204_NO_CONTENT)
async def finish_game(
    game_id: uuid.UUID,
    body: GameFinishRequest,
    user: CurrentUser,
    db: DbSession,
    background_tasks: BackgroundTasks,
) -> None:
    game = await db.get(GameSession, game_id)
    if game is None or game.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="게임을 찾을 수 없습니다."
        )
    if game.finished_at is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="이미 끝난 게임입니다.")

    game.finished_at = func.now()
    game.score = body.score
    game.max_stage = body.max_stage
    if body.score <= user.best_score:
        await db.commit()
        return

    my_rank = select(ranked_users.c.rank).where(ranked_users.c.user_id == user.id)
    previous_rank = await db.scalar(my_rank)
    user.best_score = body.score
    user.best_score_at = func.now()
    await db.commit()

    rank = await db.scalar(my_rank)
    # 같은 등수에서 점수만 올린 것은 순위 변동으로 알리지 않는다.
    is_new_leader = rank <= LEADER_RANK_LIMIT and rank != previous_rank
    leader = RankingLeader(rank=rank, nickname=user.nickname) if is_new_leader else None
    background_tasks.add_task(broadcast_ranking_notice, RankingNotice(leader=leader))

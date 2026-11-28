"""싱글 플레이 기록.

- POST /games               게임 시작 (서버가 시작 시각 기록)
- POST /games/{id}/finish   게임 종료, 점수 제출. 최고 점수를 넘으면 랭킹에 반영한다.
"""

import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func

from app.api.deps import CurrentUser, DbSession
from app.models import GameSession
from app.schemas.game import GameFinishRequest, GameStartResponse

router = APIRouter(prefix="/games", tags=["games"])


@router.post("", response_model=GameStartResponse, response_model_by_alias=True)
async def start_game(user: CurrentUser, db: DbSession) -> GameStartResponse:
    game = GameSession(user_id=user.id)
    db.add(game)
    await db.commit()
    return GameStartResponse(game_id=game.id)


@router.post("/{game_id}/finish", status_code=status.HTTP_204_NO_CONTENT)
async def finish_game(
    game_id: uuid.UUID, body: GameFinishRequest, user: CurrentUser, db: DbSession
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
    if body.score > user.best_score:
        user.best_score = body.score
        user.best_score_at = func.now()
    await db.commit()

from sqlalchemy import update

from app.core.database import SessionLocal
from app.models import BattleMatch, User
from app.services.battle_room import MatchResult


async def save_match_result(result: MatchResult) -> None:
    """대전 결과를 battle_matches에 남기고 승패를 사용자 전적(wins/losses)에 더한다."""
    left_id, right_id = result.player_ids
    winner_id = None if result.winner_seat is None else result.player_ids[result.winner_seat]

    async with SessionLocal() as db:
        db.add(
            BattleMatch(
                player1_id=left_id,
                player2_id=right_id,
                winner_id=winner_id,
                player1_score=result.scores[0],
                player2_score=result.scores[1],
                end_reason=result.end_reason,
                started_at=result.started_at,
                ended_at=result.ended_at,
            )
        )
        if winner_id is not None:
            loser_id = right_id if winner_id == left_id else left_id
            # 읽고 더해서 쓰지 않고 DB에서 바로 1을 더한다. (동시에 끝난 다른 대전과 겹쳐도 안전)
            await db.execute(update(User).where(User.id == winner_id).values(wins=User.wins + 1))
            await db.execute(update(User).where(User.id == loser_id).values(losses=User.losses + 1))
        await db.commit()

from datetime import datetime

from app.schemas.base import CamelModel


class RankingEntry(CamelModel):
    """프론트엔드 types/api.ts 의 RankingEntry 와 맞춘다. (camelCase 응답)"""

    rank: int
    user_id: int
    nickname: str
    best_score: int
    best_score_at: datetime


class RankingLeader(CamelModel):
    rank: int
    nickname: str


class RankingNotice(CamelModel):
    """/ws/rankings 메시지. 프론트엔드 types/api.ts 의 RankingNotice 와 맞춘다."""

    # 최고 점수를 갱신해 1~3등이 된 사람 (등수가 그대로여도 포함). 해당이 없으면 null
    leader: RankingLeader | None

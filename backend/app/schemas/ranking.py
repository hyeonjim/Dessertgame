from datetime import datetime

from app.schemas.base import CamelModel


class RankingEntry(CamelModel):
    """프론트엔드 types/api.ts 의 RankingEntry 와 맞춘다. (camelCase 응답)"""

    rank: int
    user_id: int
    nickname: str
    best_score: int
    best_score_at: datetime

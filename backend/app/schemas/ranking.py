from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class RankingEntry(BaseModel):
    """프론트엔드 shared/api/types.ts 의 RankingEntry 와 맞춘다. (camelCase 응답)"""

    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    rank: int
    user_id: int
    nickname: str
    provider: Literal["kakao", "guest"]
    best_score: int
    best_score_at: datetime

from pydantic import BaseModel


class VisitResponse(BaseModel):
    """프론트엔드 features/visits/api.ts 의 VisitCount 와 맞춘다."""

    today: int
    total: int

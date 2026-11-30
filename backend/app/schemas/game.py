import uuid
from typing import Annotated

from pydantic import Field

from app.schemas.base import CamelModel


class GameStartResponse(CamelModel):
    game_id: uuid.UUID


class GameFinishRequest(CamelModel):
    score: Annotated[int, Field(ge=0)]
    max_stage: Annotated[int, Field(ge=1, le=11)]

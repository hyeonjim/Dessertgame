import uuid
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class GameStartResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    game_id: uuid.UUID


class GameFinishRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    score: Annotated[int, Field(ge=0)]
    max_stage: Annotated[int, Field(ge=1, le=11)]

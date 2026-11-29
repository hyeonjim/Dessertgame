from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints
from pydantic.alias_generators import to_camel

# 2~12자, 한글·영문·숫자. 앞뒤 공백은 지운다. 다른 사람과 같은 닉네임도 쓸 수 있다.
Nickname = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=2, max_length=12, pattern=r"^[가-힣a-zA-Z0-9]+$"
    ),
]


class GuestLoginRequest(BaseModel):
    nickname: Nickname


class NicknameUpdateRequest(BaseModel):
    nickname: Nickname


class UserResponse(BaseModel):
    """프론트엔드 shared/api/types.ts 의 User 와 맞춘다. (camelCase 응답)"""

    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True, from_attributes=True)

    id: int
    provider: Literal["kakao", "guest"]
    nickname: str
    profile_image_url: str | None
    best_score: int
    wins: int
    losses: int

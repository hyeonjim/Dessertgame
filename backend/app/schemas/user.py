from typing import Annotated, Literal

from pydantic import BaseModel, StringConstraints

from app.schemas.base import CamelModel
from app.services.random_nickname import Language

# 2~12자, 한글·영문·숫자. 앞뒤 공백은 지운다. 다른 사람과 같은 닉네임은 쓸 수 없다.
Nickname = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=2, max_length=12, pattern=r"^[가-힣a-zA-Z0-9]+$"
    ),
]


class GuestLoginRequest(CamelModel):
    """닉네임을 정하지 않으면 서버가 이 언어로 랜덤하게 만든다.
    continue_existing: 이미 있는 비회원의 닉네임이면 그 기록을 이어서 쓴다."""

    language: Language = "ko"
    nickname: Nickname | None = None
    continue_existing: bool = False


class RandomNicknameResponse(BaseModel):
    nickname: str


class NicknameUpdateRequest(BaseModel):
    nickname: Nickname


class UserResponse(CamelModel):
    """프론트엔드 types/api.ts 의 User 와 맞춘다. (camelCase 응답)"""

    id: int
    provider: Literal["kakao", "guest"]
    nickname: str
    best_score: int
    wins: int
    losses: int


class GuestTokenResponse(CamelModel):
    """itch.io 빌드용 비회원 로그인 응답. 쿠키 대신 토큰을 본문으로 돌려준다."""

    access_token: str
    user: UserResponse

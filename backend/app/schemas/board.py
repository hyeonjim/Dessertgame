"""버그 제보 및 문의 댓글 요청·응답. 프론트엔드 features/board/api.ts 의 타입과 맞춘다."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints
from pydantic.alias_generators import to_camel

# 앞뒤 공백을 지운 뒤 비어 있으면 안 된다.
CommentContent = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)
]


class CommentCreateRequest(BaseModel):
    content: CommentContent


class ReplyResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    id: int
    # 카카오 회원만 닉네임을 보여 준다. 비회원(게스트·로그인 안 함)은 None
    nickname: str | None
    content: str
    # 보는 사람이 지울 수 있는 글인지 (본인이 쓴 글, 관리자는 전부)
    can_delete: bool


class CommentResponse(ReplyResponse):
    reply_count: int

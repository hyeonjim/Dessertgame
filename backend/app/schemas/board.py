"""버그 제보 및 문의 댓글 요청·응답. 프론트엔드 types/api.ts 와 맞춘다."""

from typing import Annotated

from pydantic import BaseModel, StringConstraints

from app.schemas.base import CamelModel

# 앞뒤 공백을 지운 뒤 비어 있으면 안 된다.
CommentContent = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)
]


class CommentCreateRequest(BaseModel):
    content: CommentContent


class ReplyResponse(CamelModel):
    id: int
    # 로그인하지 않고 쓴 글은 None
    nickname: str | None
    content: str
    # 보는 사람이 지울 수 있는 글인지 (본인이 쓴 글, 관리자는 전부)
    can_delete: bool


class CommentResponse(ReplyResponse):
    reply_count: int


class CommentPageResponse(CamelModel):
    comments: list[CommentResponse]
    # 실제로 보낸 페이지 번호 (1부터)
    page: int
    total_pages: int

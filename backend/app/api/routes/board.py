"""버그 제보 및 문의 댓글. 읽기·쓰기 모두 로그인하지 않아도 된다.
카카오 회원만 닉네임을 보여 주고, 비회원(게스트·로그인 안 함)은 닉네임 없이 응답한다.

- GET  /board/comments                최신 댓글 100개 (대댓글 수 포함)
- POST /board/comments                댓글 쓰기
- GET  /board/comments/{id}/replies   대댓글 목록 (오래된 순)
- POST /board/comments/{id}/replies   대댓글 쓰기 (댓글에만 달 수 있다)
"""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import case, func, select
from sqlalchemy.orm import aliased

from app.api.deps import DbSession, OptionalUser
from app.models import BoardComment, User
from app.schemas.board import CommentCreateRequest, CommentResponse, ReplyResponse

router = APIRouter(prefix="/board/comments", tags=["board"])

COMMENT_LIST_LIMIT = 100

# 카카오 회원이면 닉네임, 아니면 NULL (작성자 없는 댓글은 outer join 으로 NULL)
author_nickname = case((User.provider == "kakao", User.nickname)).label("nickname")


def nickname_of(user: User | None) -> str | None:
    return user.nickname if user is not None and user.provider == "kakao" else None


@router.get("", response_model=list[CommentResponse])
async def read_comments(db: DbSession) -> list[CommentResponse]:
    reply = aliased(BoardComment)
    reply_count = select(func.count()).where(reply.parent_id == BoardComment.id).scalar_subquery()
    rows = await db.execute(
        select(
            BoardComment.id,
            BoardComment.content,
            author_nickname,
            reply_count.label("reply_count"),
        )
        .outerjoin(User, User.id == BoardComment.user_id)
        .where(BoardComment.parent_id.is_(None))
        .order_by(BoardComment.id.desc())
        .limit(COMMENT_LIST_LIMIT)
    )
    return [CommentResponse.model_validate(row, from_attributes=True) for row in rows]


@router.post("", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
async def create_comment(
    body: CommentCreateRequest, user: OptionalUser, db: DbSession
) -> CommentResponse:
    comment = BoardComment(user_id=user.id if user else None, content=body.content)
    db.add(comment)
    await db.commit()
    return CommentResponse(
        id=comment.id, nickname=nickname_of(user), content=comment.content, reply_count=0
    )


async def ensure_comment_exists(comment_id: int, db: DbSession) -> None:
    """대댓글을 달 수 있는 댓글(대댓글이 아닌 것)이 없으면 404"""
    comment = await db.get(BoardComment, comment_id)
    if comment is None or comment.parent_id is not None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="댓글이 없습니다.")


@router.get("/{comment_id}/replies", response_model=list[ReplyResponse])
async def read_replies(comment_id: int, db: DbSession) -> list[ReplyResponse]:
    await ensure_comment_exists(comment_id, db)
    rows = await db.execute(
        select(BoardComment.id, BoardComment.content, author_nickname)
        .outerjoin(User, User.id == BoardComment.user_id)
        .where(BoardComment.parent_id == comment_id)
        .order_by(BoardComment.id)
    )
    return [ReplyResponse.model_validate(row, from_attributes=True) for row in rows]


@router.post(
    "/{comment_id}/replies", response_model=ReplyResponse, status_code=status.HTTP_201_CREATED
)
async def create_reply(
    comment_id: int, body: CommentCreateRequest, user: OptionalUser, db: DbSession
) -> ReplyResponse:
    await ensure_comment_exists(comment_id, db)
    reply = BoardComment(
        user_id=user.id if user else None, parent_id=comment_id, content=body.content
    )
    db.add(reply)
    await db.commit()
    return ReplyResponse(id=reply.id, nickname=nickname_of(user), content=reply.content)

from datetime import datetime

from sqlalchemy import BigInteger, DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class BoardComment(Base):
    """버그 제보 및 문의 댓글. parent_id 가 있으면 그 댓글에 단 대댓글이다.
    로그인하지 않고 쓴 댓글은 user_id 가 없다."""

    __tablename__ = "board_comments"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    parent_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("board_comments.id", ondelete="CASCADE"), index=True
    )
    content: Mapped[str] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

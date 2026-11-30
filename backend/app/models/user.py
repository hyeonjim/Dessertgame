from datetime import datetime

from sqlalchemy import BigInteger, DateTime, Index, String, UniqueConstraint, false, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class User(Base):
    """카카오 사용자와 비회원을 함께 저장한다. provider로 구분."""

    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint("provider", "provider_id", name="uq_users_provider_provider_id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    provider: Mapped[str] = mapped_column(String(10))  # 'kakao' | 'guest'
    provider_id: Mapped[str | None] = mapped_column(String(64))
    nickname: Mapped[str] = mapped_column(String(12))

    best_score: Mapped[int] = mapped_column(default=0, server_default="0")
    best_score_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    wins: Mapped[int] = mapped_column(default=0, server_default="0")
    losses: Mapped[int] = mapped_column(default=0, server_default="0")
    # 게시판의 모든 글을 지울 수 있다. 화면에서 지정하는 기능은 없고 DB에서 직접 켠다.
    is_admin: Mapped[bool] = mapped_column(default=False, server_default=false())

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_login_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


# 대소문자만 다른 닉네임도 같은 닉네임으로 본다.
Index("uq_users_nickname_lower", func.lower(User.nickname), unique=True)

# 랭킹 조회: 최고 점수 내림차순, 동점이면 먼저 달성한 순
Index("ix_users_ranking", User.best_score.desc(), User.best_score_at.asc())

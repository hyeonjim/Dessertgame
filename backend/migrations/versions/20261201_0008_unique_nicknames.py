"""닉네임 중복 금지: 겹치는 닉네임에 숫자를 붙이고 고유 인덱스 추가

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-01
"""

from collections.abc import Sequence
from itertools import count

import sqlalchemy as sa
from alembic import op

revision: str = "0008"
down_revision: str | Sequence[str] | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

NICKNAME_MAX_LENGTH = 12


def upgrade() -> None:
    connection = op.get_bind()
    # 바꾸는 동안 새 사용자가 생겨 다시 겹치지 않게 한다.
    connection.execute(sa.text("LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE"))
    # 카카오 회원, 최고 점수가 높은 사람, 먼저 만든 사람 순으로 닉네임을 그대로 쓴다.
    users = connection.execute(
        sa.text(
            "SELECT id, nickname, lower(nickname) AS key FROM users"
            " ORDER BY (provider = 'kakao') DESC, best_score DESC, id"
        )
    ).all()
    used_keys = {user.key for user in users}
    kept_keys: set[str] = set()
    for user in users:
        if user.key not in kept_keys:
            kept_keys.add(user.key)
            continue
        for number in count(2):
            suffix = str(number)
            nickname = user.nickname[: NICKNAME_MAX_LENGTH - len(suffix)] + suffix
            key = connection.scalar(sa.text("SELECT lower(:nickname)"), {"nickname": nickname})
            if key not in used_keys:
                break
        used_keys.add(key)
        connection.execute(
            sa.text("UPDATE users SET nickname = :nickname WHERE id = :id"),
            {"nickname": nickname, "id": user.id},
        )

    op.create_index(
        "uq_users_nickname_lower", "users", [sa.text("lower(nickname)")], unique=True
    )


def downgrade() -> None:
    op.drop_index("uq_users_nickname_lower", table_name="users")

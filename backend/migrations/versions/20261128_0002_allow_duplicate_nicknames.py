"""닉네임 중복 허용: 닉네임 고유 인덱스 삭제

Revision ID: 0002
Revises: 0001
Create Date: 2026-11-28
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | Sequence[str] | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_index("uq_users_nickname_lower", table_name="users")


def downgrade() -> None:
    op.create_index(
        "uq_users_nickname_lower", "users", [sa.text("lower(nickname)")], unique=True
    )

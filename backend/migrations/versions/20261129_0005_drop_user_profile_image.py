"""카카오 프로필 사진 제거: users.profile_image_url 삭제

Revision ID: 0005
Revises: 0004
Create Date: 2026-11-29
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | Sequence[str] | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_column("users", "profile_image_url")


def downgrade() -> None:
    op.add_column("users", sa.Column("profile_image_url", sa.String(length=512), nullable=True))

"""초기 스키마: users, game_sessions, battle_matches

Revision ID: 0001
Revises:
Create Date: 2026-11-28
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = ("users", "game_sessions", "battle_matches")


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.BigInteger(), sa.Identity(), nullable=False),
        sa.Column("provider", sa.String(length=10), nullable=False),
        sa.Column("provider_id", sa.String(length=64), nullable=True),
        sa.Column("nickname", sa.String(length=12), nullable=False),
        sa.Column("best_score", sa.Integer(), server_default="0", nullable=False),
        sa.Column("best_score_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("wins", sa.Integer(), server_default="0", nullable=False),
        sa.Column("losses", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "last_login_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_users"),
        sa.UniqueConstraint("provider", "provider_id", name="uq_users_provider_provider_id"),
    )
    op.create_index(
        "uq_users_nickname_lower", "users", [sa.text("lower(nickname)")], unique=True
    )
    op.create_index(
        "ix_users_ranking", "users", [sa.text("best_score DESC"), sa.text("best_score_at ASC")]
    )

    op.create_table(
        "game_sessions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "started_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("max_stage", sa.SmallInteger(), nullable=True),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name="fk_game_sessions_user_id_users", ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name="pk_game_sessions"),
    )
    op.create_index("ix_game_sessions_user_id", "game_sessions", ["user_id"])

    op.create_table(
        "battle_matches",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("player1_id", sa.BigInteger(), nullable=False),
        sa.Column("player2_id", sa.BigInteger(), nullable=False),
        sa.Column("winner_id", sa.BigInteger(), nullable=True),
        sa.Column("player1_score", sa.Integer(), nullable=False),
        sa.Column("player2_score", sa.Integer(), nullable=False),
        sa.Column("end_reason", sa.String(length=16), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["player1_id"],
            ["users.id"],
            name="fk_battle_matches_player1_id_users",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["player2_id"],
            ["users.id"],
            name="fk_battle_matches_player2_id_users",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["winner_id"],
            ["users.id"],
            name="fk_battle_matches_winner_id_users",
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_battle_matches"),
    )
    op.create_index("ix_battle_matches_player1_id", "battle_matches", ["player1_id"])
    op.create_index("ix_battle_matches_player2_id", "battle_matches", ["player2_id"])

    # Supabase는 테이블을 공개 REST API로 자동 노출한다.
    # RLS를 켜고 정책을 두지 않으면, 외부 직접 접근은 막히고 FastAPI(DB 소유자 권한)만 접근할 수 있다.
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_index("ix_battle_matches_player2_id", table_name="battle_matches")
    op.drop_index("ix_battle_matches_player1_id", table_name="battle_matches")
    op.drop_table("battle_matches")
    op.drop_index("ix_game_sessions_user_id", table_name="game_sessions")
    op.drop_table("game_sessions")
    op.drop_index("ix_users_ranking", table_name="users")
    op.drop_index("uq_users_nickname_lower", table_name="users")
    op.drop_table("users")

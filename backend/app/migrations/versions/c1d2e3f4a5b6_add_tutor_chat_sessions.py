"""add tutor chat sessions

Revision ID: c1d2e3f4a5b6
Revises: b6bd31b40924
Create Date: 2026-05-21 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "c1d2e3f4a5b6"
down_revision: Union[str, None] = "b6bd31b40924"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    existing = inspector.get_table_names()

    if "tutor_chat_sessions" not in existing:
        op.create_table(
            "tutor_chat_sessions",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("course_id", sa.Integer(), nullable=False),
            sa.Column("title", sa.String(), nullable=False, server_default=sa.text("'New chat'")),
            sa.Column("style", sa.String(), nullable=False, server_default=sa.text("'helpful'")),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
            sa.Column("last_message_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.ForeignKeyConstraint(["course_id"], ["courses.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_tutor_chat_sessions_user_id", "tutor_chat_sessions", ["user_id"])
        op.create_index("ix_tutor_chat_sessions_course_id", "tutor_chat_sessions", ["course_id"])
        op.create_index("ix_tutor_chat_sessions_last_message_at", "tutor_chat_sessions", ["last_message_at"])

    if "tutor_chat_messages" not in existing:
        op.create_table(
            "tutor_chat_messages",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("session_id", sa.Integer(), nullable=False),
            sa.Column("role", sa.String(), nullable=False),
            sa.Column("content", sa.Text(), nullable=False),
            sa.Column("sources_json", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
            sa.ForeignKeyConstraint(["session_id"], ["tutor_chat_sessions.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_tutor_chat_messages_session_id", "tutor_chat_messages", ["session_id"])
        op.create_index("ix_tutor_chat_messages_created_at", "tutor_chat_messages", ["created_at"])


def downgrade() -> None:
    op.drop_index("ix_tutor_chat_messages_created_at", table_name="tutor_chat_messages")
    op.drop_index("ix_tutor_chat_messages_session_id", table_name="tutor_chat_messages")
    op.drop_table("tutor_chat_messages")

    op.drop_index("ix_tutor_chat_sessions_last_message_at", table_name="tutor_chat_sessions")
    op.drop_index("ix_tutor_chat_sessions_course_id", table_name="tutor_chat_sessions")
    op.drop_index("ix_tutor_chat_sessions_user_id", table_name="tutor_chat_sessions")
    op.drop_table("tutor_chat_sessions")

"""add created_at to assignment_submissions and highlights to assignment_feedback

Revision ID: 8b9c1d2e3f4a
Revises: 7e1a4d3c8b62
Create Date: 2026-06-11 05:20:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "8b9c1d2e3f4a"
down_revision: Union[str, None] = "7e1a4d3c8b62"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE assignment_submissions
            ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    """)
    op.execute("""
        ALTER TABLE assignment_feedback
            ADD COLUMN IF NOT EXISTS highlights JSON
    """)


def downgrade() -> None:
    op.execute("ALTER TABLE assignment_feedback DROP COLUMN IF EXISTS highlights")
    op.execute("ALTER TABLE assignment_submissions DROP COLUMN IF EXISTS created_at")

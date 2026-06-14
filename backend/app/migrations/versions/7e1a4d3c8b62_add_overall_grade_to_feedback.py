"""add overall_grade to assignment_feedback

Module 4 now scores 1-10 with a letter grade (M4-R2).

Revision ID: 7e1a4d3c8b62
Revises: 6d9f3a2b7c51
Create Date: 2026-06-02 13:55:00.000000
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "7e1a4d3c8b62"
down_revision: Union[str, None] = "6d9f3a2b7c51"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    columns = {c["name"] for c in inspector.get_columns("assignment_feedback")}
    if "overall_grade" not in columns:
        op.add_column(
            "assignment_feedback",
            sa.Column("overall_grade", sa.String(), nullable=True),
        )


def downgrade() -> None:
    op.drop_column("assignment_feedback", "overall_grade")

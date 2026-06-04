"""add chunk_id and source_slide_numbers to generated_questions

Per-question slide attribution (M2-R5) and a link back to the source chunk for
chunk-driven generation (M2-R3).

Revision ID: 5c8e2f1a6b40
Revises: 4b7c1d2e9a30
Create Date: 2026-06-02 13:20:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "5c8e2f1a6b40"
down_revision: Union[str, None] = "4b7c1d2e9a30"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    columns = {c["name"] for c in inspector.get_columns("generated_questions")}
    if "chunk_id" not in columns:
        op.add_column(
            "generated_questions",
            sa.Column("chunk_id", sa.Integer(), nullable=True),
        )
    if "source_slide_numbers" not in columns:
        op.add_column(
            "generated_questions",
            sa.Column("source_slide_numbers", sa.Text(), nullable=True),
        )


def downgrade() -> None:
    op.drop_column("generated_questions", "source_slide_numbers")
    op.drop_column("generated_questions", "chunk_id")

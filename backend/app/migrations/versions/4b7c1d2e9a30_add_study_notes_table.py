"""add study_notes table

Separates Module 3 study notes from the Module 1 Summary row so the two
features no longer overwrite each other.

Revision ID: 4b7c1d2e9a30
Revises: 3ef1a054536c
Create Date: 2026-06-02 13:05:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "4b7c1d2e9a30"
down_revision: Union[str, None] = "3ef1a054536c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    if "study_notes" not in inspector.get_table_names():
        op.create_table(
            "study_notes",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column(
                "material_id",
                sa.Integer(),
                sa.ForeignKey("course_materials.id"),
                nullable=False,
                unique=True,
            ),
            sa.Column("content", sa.Text(), nullable=False),
            sa.Column("key_concepts", sa.Text(), nullable=True),
            sa.Column("user_content", sa.Text(), nullable=True),
            sa.Column("updated_at", sa.DateTime(), nullable=False),
        )


def downgrade() -> None:
    op.drop_table("study_notes")

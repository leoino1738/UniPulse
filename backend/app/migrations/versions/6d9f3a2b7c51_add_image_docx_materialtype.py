"""add DOCX and IMAGE values to materialtype enum

The model has had DOCX for a while and now adds IMAGE, but the Postgres enum
type only ever contained the original five values. DOCX uploads were never
enabled at the router, so the drift was latent; enabling DOCX + image uploads
(M3-R1) requires both values to exist in the enum.

Revision ID: 6d9f3a2b7c51
Revises: 5c8e2f1a6b40
Create Date: 2026-06-02 13:40:00.000000
"""

from typing import Sequence, Union
from alembic import op

revision: str = "6d9f3a2b7c51"
down_revision: Union[str, None] = "5c8e2f1a6b40"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    # Only Postgres has a native ENUM type to alter. On SQLite the column is a
    # VARCHAR + CHECK created from the model, so there is nothing to migrate.
    if bind.dialect.name == "postgresql":
        with op.get_context().autocommit_block():
            op.execute("ALTER TYPE materialtype ADD VALUE IF NOT EXISTS 'DOCX'")
            op.execute("ALTER TYPE materialtype ADD VALUE IF NOT EXISTS 'IMAGE'")


def downgrade() -> None:
    # Postgres does not support removing enum values; intentionally a no-op.
    pass

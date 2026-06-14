"""merge divergent heads (tutor_sessions + exam_submissions)

Revision ID: 3ef1a054536c
Revises: c1d2e3f4a5b6, f2c3d4e5a6b7
Create Date: 2026-06-02 12:55:50.949563

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3ef1a054536c'
down_revision: Union[str, None] = ('c1d2e3f4a5b6', 'f2c3d4e5a6b7')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass

"""merge_heads

Revision ID: 8a4f15ed561a
Revises: 0abb96fa5beb, f3a9c821bd04
Create Date: 2026-05-14 04:14:27.237965

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8a4f15ed561a'
down_revision: Union[str, None] = ('0abb96fa5beb', 'f3a9c821bd04')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass

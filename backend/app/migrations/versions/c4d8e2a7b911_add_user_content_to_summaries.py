"""add user_content to summaries

Revision ID: c4d8e2a7b911
Revises: b6bd31b40924
Create Date: 2026-05-21 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c4d8e2a7b911'
down_revision: Union[str, None] = 'b6bd31b40924'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('summaries', sa.Column('user_content', sa.Text(), nullable=True))
    op.add_column(
        'summaries',
        sa.Column(
            'updated_at',
            sa.DateTime(),
            nullable=False,
            server_default=sa.text('NOW()'),
        ),
    )


def downgrade() -> None:
    op.drop_column('summaries', 'updated_at')
    op.drop_column('summaries', 'user_content')

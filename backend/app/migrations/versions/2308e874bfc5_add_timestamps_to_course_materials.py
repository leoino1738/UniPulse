"""add timestamps to course_materials
Revision ID: 2308e874bfc5
Revises: d995e3d91146
Create Date: 2026-04-14 04:08:45.668833
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2308e874bfc5'
down_revision: Union[str, None] = 'd995e3d91146'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.add_column('course_materials', sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('NOW()')))
    op.add_column('course_materials', sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('NOW()')))

def downgrade() -> None:
    op.drop_column('course_materials', 'updated_at')
    op.drop_column('course_materials', 'created_at')

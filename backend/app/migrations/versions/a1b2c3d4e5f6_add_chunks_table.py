"""add chunks table
Revision ID: a1b2c3d4e5f6
Revises: 2308e874bfc5
Create Date: 2026-04-23 00:30:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = '2308e874bfc5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    if 'chunks' not in inspector.get_table_names():
        op.create_table(
            'chunks',
            sa.Column('id', sa.Integer(), primary_key=True),
            sa.Column('material_id', sa.Integer(), sa.ForeignKey('course_materials.id'), nullable=False),
            sa.Column('order_index', sa.Integer(), nullable=False),
            sa.Column('title', sa.String(), nullable=False),
            sa.Column('content', sa.Text(), nullable=False),
            sa.Column('source_slide_numbers', sa.Text(), nullable=False),
        )
        op.create_index('ix_chunks_material_id', 'chunks', ['material_id'])

def downgrade() -> None:
    op.drop_index('ix_chunks_material_id', table_name='chunks')
    op.drop_table('chunks')

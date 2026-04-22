"""add question_sets table and link generated_questions

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-04-23 01:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'question_sets',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('course_id', sa.Integer(), sa.ForeignKey('courses.id'), nullable=False),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
    )
    op.create_index('ix_question_sets_course_id', 'question_sets', ['course_id'])

    op.add_column(
        'generated_questions',
        sa.Column('set_id', sa.Integer(), sa.ForeignKey('question_sets.id'), nullable=True),
    )
    op.create_index('ix_generated_questions_set_id', 'generated_questions', ['set_id'])


def downgrade() -> None:
    op.drop_index('ix_generated_questions_set_id', table_name='generated_questions')
    op.drop_column('generated_questions', 'set_id')
    op.drop_index('ix_question_sets_course_id', table_name='question_sets')
    op.drop_table('question_sets')

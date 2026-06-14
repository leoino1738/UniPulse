"""add generated_questions set_id/unit/created_at columns

Originally auto-generated as "add_calendar_events_table" with a destructive
op.drop_table('calendar_events') in upgrade() that would have wiped the
calendar table. The drop and its inverse have been removed; the migration now
only does what its real purpose was: adding columns to generated_questions.

Revision ID: 0abb96fa5beb
Revises: b2c3d4e5f6a7
Create Date: 2026-05-09 09:47:51.237645

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel

# revision identifiers, used by Alembic.
revision: str = '0abb96fa5beb'
down_revision: Union[str, None] = 'b2c3d4e5f6a7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('generated_questions', sa.Column('set_id', sa.Integer(), nullable=True))
    op.add_column('generated_questions', sa.Column('unit', sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.add_column(
        'generated_questions',
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('NOW()')),
    )
    op.create_index(op.f('ix_generated_questions_set_id'), 'generated_questions', ['set_id'], unique=False)
    op.create_index(op.f('ix_generated_questions_unit'), 'generated_questions', ['unit'], unique=False)
    op.create_foreign_key(None, 'generated_questions', 'question_sets', ['set_id'], ['id'])


def downgrade() -> None:
    op.drop_constraint(None, 'generated_questions', type_='foreignkey')
    op.drop_index(op.f('ix_generated_questions_unit'), table_name='generated_questions')
    op.drop_index(op.f('ix_generated_questions_set_id'), table_name='generated_questions')
    op.drop_column('generated_questions', 'created_at')
    op.drop_column('generated_questions', 'unit')
    op.drop_column('generated_questions', 'set_id')

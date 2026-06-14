"""reconcile schema drift across course_materials, assignment_feedback, generated_questions

Several columns declared in the models had no migration backing them, and
some past migrations were skipped on certain developer databases (the
alembic_version table recorded them, but the SQL never ran). This migration
brings every environment to a consistent state by re-asserting the missing
columns with IF NOT EXISTS so it is a no-op on already-correct databases.

Columns added (if missing):
- course_materials.created_at, course_materials.updated_at
- assignment_feedback.strengths, improvements, next_steps
- generated_questions.set_id (+ index + FK to question_sets)
- generated_questions.unit (+ index)
- generated_questions.created_at

Revision ID: a7b3c2d1e9f4
Revises: c4d8e2a7b911
Create Date: 2026-05-21 04:30:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = 'a7b3c2d1e9f4'
down_revision: Union[str, None] = 'c4d8e2a7b911'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE course_materials
            ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT NOW(),
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    """)

    op.execute("""
        ALTER TABLE assignment_feedback
            ADD COLUMN IF NOT EXISTS strengths JSON,
            ADD COLUMN IF NOT EXISTS improvements JSON,
            ADD COLUMN IF NOT EXISTS next_steps JSON
    """)

    op.execute("""
        ALTER TABLE generated_questions
            ADD COLUMN IF NOT EXISTS set_id INTEGER,
            ADD COLUMN IF NOT EXISTS unit VARCHAR,
            ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT NOW()
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_generated_questions_set_id
            ON generated_questions (set_id)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_generated_questions_unit
            ON generated_questions (unit)
    """)

    op.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1
                FROM information_schema.table_constraints
                WHERE table_name = 'generated_questions'
                  AND constraint_type = 'FOREIGN KEY'
                  AND constraint_name = 'fk_generated_questions_set_id_question_sets'
            ) THEN
                ALTER TABLE generated_questions
                    ADD CONSTRAINT fk_generated_questions_set_id_question_sets
                    FOREIGN KEY (set_id) REFERENCES question_sets(id);
            END IF;
        END
        $$;
    """)


def downgrade() -> None:
    op.execute("""
        ALTER TABLE generated_questions
            DROP CONSTRAINT IF EXISTS fk_generated_questions_set_id_question_sets
    """)
    op.execute("DROP INDEX IF EXISTS ix_generated_questions_unit")
    op.execute("DROP INDEX IF EXISTS ix_generated_questions_set_id")
    op.execute("""
        ALTER TABLE generated_questions
            DROP COLUMN IF EXISTS created_at,
            DROP COLUMN IF EXISTS unit,
            DROP COLUMN IF EXISTS set_id
    """)
    op.execute("""
        ALTER TABLE assignment_feedback
            DROP COLUMN IF EXISTS next_steps,
            DROP COLUMN IF EXISTS improvements,
            DROP COLUMN IF EXISTS strengths
    """)
    op.execute("""
        ALTER TABLE course_materials
            DROP COLUMN IF EXISTS updated_at,
            DROP COLUMN IF EXISTS created_at
    """)

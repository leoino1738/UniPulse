"""add exam_submissions table

Revision ID: f2c3d4e5a6b7
Revises: e1f2a3b4c5d6
Create Date: 2026-05-28 12:00:00.000000
"""
from typing import Sequence, Union

from alembic import op

revision: str = 'f2c3d4e5a6b7'
down_revision: Union[str, None] = 'e1f2a3b4c5d6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS exam_submissions (
            id              SERIAL PRIMARY KEY,
            user_id         INTEGER NOT NULL REFERENCES users(id),
            paper_id        INTEGER NOT NULL REFERENCES generated_exam_papers(id),
            answers         TEXT      NOT NULL DEFAULT '{}',
            submitted_at    TIMESTAMP NOT NULL DEFAULT NOW(),
            status          VARCHAR   NOT NULL DEFAULT 'submitted',
            score           INTEGER,
            marking_result  TEXT,
            marked_at       TIMESTAMP
        )
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_exam_submissions_user_id
            ON exam_submissions (user_id)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_exam_submissions_paper_id
            ON exam_submissions (paper_id)
    """)


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_exam_submissions_paper_id")
    op.execute("DROP INDEX IF EXISTS ix_exam_submissions_user_id")
    op.execute("DROP TABLE IF EXISTS exam_submissions")

"""
Revision ID: e1f2a3b4c5d6
Revises: a7b3c2d1e9f4
Create Date: 2026-05-28 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = 'e1f2a3b4c5d6'
down_revision: Union[str, None] = 'a7b3c2d1e9f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── exam_configs ─────────────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS exam_configs (
            id               SERIAL PRIMARY KEY,
            user_id          INTEGER NOT NULL REFERENCES users(id),
            course_id        INTEGER NOT NULL REFERENCES courses(id),
            name             VARCHAR NOT NULL,
            total_marks      INTEGER NOT NULL DEFAULT 100,
            duration_minutes INTEGER NOT NULL DEFAULT 120,
            difficulty_mix   VARCHAR NOT NULL DEFAULT '{"easy": 0.3, "medium": 0.5, "hard": 0.2}',
            section_config   VARCHAR NOT NULL DEFAULT '[]',
            status           VARCHAR NOT NULL DEFAULT 'draft',
            generated_paper  VARCHAR,
            created_at       TIMESTAMP NOT NULL DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_exam_configs_user_id   ON exam_configs (user_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_exam_configs_course_id ON exam_configs (course_id)")

    # Rename 'title' → 'name' if the table was created with the old schema
    op.execute("""
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'exam_configs' AND column_name = 'title'
            ) THEN
                ALTER TABLE exam_configs RENAME COLUMN title TO name;
            END IF;
        END $$
    """)

    # ── exam_sections ─────────────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS exam_sections (
            id              SERIAL PRIMARY KEY,
            exam_config_id  INTEGER NOT NULL REFERENCES exam_configs(id),
            name            VARCHAR NOT NULL,
            instructions    VARCHAR NOT NULL DEFAULT '',
            question_type   VARCHAR NOT NULL DEFAULT 'MC',
            marks           INTEGER NOT NULL DEFAULT 1,
            question_count  INTEGER NOT NULL DEFAULT 10,
            weight          FLOAT   NOT NULL DEFAULT 0.0,
            source_topic_ids VARCHAR NOT NULL DEFAULT '[]',
            "order"         INTEGER NOT NULL DEFAULT 0,
            questions        VARCHAR NOT NULL DEFAULT '[]'
        )
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_exam_sections_exam_config_id
            ON exam_sections (exam_config_id)
    """)

    # Rename old columns if they exist (old schema used different names)
    op.execute("""
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'exam_sections' AND column_name = 'title'
            ) THEN
                ALTER TABLE exam_sections RENAME COLUMN title TO name;
            END IF;
        END $$
    """)
    op.execute("""
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'exam_sections' AND column_name = 'marks_per_question'
            ) THEN
                ALTER TABLE exam_sections RENAME COLUMN marks_per_question TO marks;
            END IF;
        END $$
    """)
    op.execute("""
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'exam_sections' AND column_name = 'order_index'
            ) THEN
                ALTER TABLE exam_sections RENAME COLUMN order_index TO "order";
            END IF;
        END $$
    """)

    # Add weight column for environments that had the table but are missing it
    op.execute("""
        ALTER TABLE exam_sections
            ADD COLUMN IF NOT EXISTS weight FLOAT NOT NULL DEFAULT 0.0
    """)

    # ── generated_exam_papers ─────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS generated_exam_papers (
            id             SERIAL PRIMARY KEY,
            exam_config_id INTEGER NOT NULL REFERENCES exam_configs(id),
            paper_number   INTEGER NOT NULL DEFAULT 1,
            questions      TEXT    NOT NULL DEFAULT '[]',
            model_answers  TEXT    NOT NULL DEFAULT '{}',
            created_at     TIMESTAMP NOT NULL DEFAULT NOW()
        )
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_generated_exam_papers_exam_config_id
            ON generated_exam_papers (exam_config_id)
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS generated_exam_papers")
    op.execute("DROP TABLE IF EXISTS exam_sections")
    op.execute("DROP TABLE IF EXISTS exam_configs")

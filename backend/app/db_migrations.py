"""Lightweight migration runner — ensures all required columns exist."""
import logging
from sqlalchemy import text
from models.base import engine

logger = logging.getLogger(__name__)

MIGRATIONS = [
    # users table — columns added after initial schema
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS student_id character varying",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url character varying",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false",
    # course_materials table — columns added after initial schema
    "ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS unit_id integer",
    "ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS file_size_bytes integer",
    "ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS error_message character varying",
    "ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT NOW()",
    "ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT NOW()",
    "ALTER TABLE generated_questions ADD COLUMN IF NOT EXISTS chunk_id integer",
    "ALTER TABLE generated_questions ADD COLUMN IF NOT EXISTS source_slide_numbers character varying",
    "ALTER TABLE generated_questions ADD COLUMN IF NOT EXISTS source_chunk_ids character varying",
    "ALTER TABLE generated_questions ADD COLUMN IF NOT EXISTS topic_id integer",
    "ALTER TABLE assignment_feedback ADD COLUMN IF NOT EXISTS highlights JSON",
    "ALTER TABLE assignment_feedback ADD COLUMN IF NOT EXISTS overall_grade character varying",
    "ALTER TABLE assignment_submissions ADD COLUMN IF NOT EXISTS created_at timestamp DEFAULT NOW()",
    "ALTER TABLE user_attempts ADD COLUMN IF NOT EXISTS created_at timestamp DEFAULT NOW()",
    "ALTER TABLE summaries ADD COLUMN IF NOT EXISTS user_content character varying",
    "ALTER TABLE summaries ADD COLUMN IF NOT EXISTS updated_at timestamp",
    "ALTER TABLE summaries ADD COLUMN IF NOT EXISTS has_user_edits boolean DEFAULT false",
    "ALTER TABLE exam_configs ADD COLUMN IF NOT EXISTS name character varying",
    "ALTER TABLE exam_sections ADD COLUMN IF NOT EXISTS name character varying",
    "ALTER TABLE exam_sections ADD COLUMN IF NOT EXISTS marks integer DEFAULT 1",
    "ALTER TABLE exam_sections ADD COLUMN IF NOT EXISTS weight float DEFAULT 0.0",
    'ALTER TABLE exam_sections ADD COLUMN IF NOT EXISTS "order" integer DEFAULT 0',
    # Older databases created strengths/improvements/next_steps as text[]; the
    # model expects JSON. Convert in place, preserving any existing rows.
    """
    DO $$
    BEGIN
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'assignment_feedback'
              AND column_name = 'strengths'
              AND data_type = 'ARRAY'
        ) THEN
            ALTER TABLE assignment_feedback
                ALTER COLUMN strengths TYPE json USING to_json(strengths),
                ALTER COLUMN improvements TYPE json USING to_json(improvements),
                ALTER COLUMN next_steps TYPE json USING to_json(next_steps);
        END IF;
    END $$;
    """,
]

DATA_FIXES = [
    "UPDATE assignment_feedback SET overall_score = overall_score / 10.0 WHERE overall_score > 10",
    "UPDATE feedback_criteria_scores SET score = score / 10.0 WHERE score > 10",
]

def run_migrations():
    """Run all migrations. Safe to call multiple times — IF NOT EXISTS handles idempotency."""
    with engine.connect() as conn:
        for sql in MIGRATIONS:
            try:
                conn.execute(text(sql))
            except Exception as e:
                logger.warning(f"Migration skipped: {e}")
        conn.commit()
    logger.info(f"DB migrations complete ({len(MIGRATIONS)} checked)")

    # One-time data normalisation: old AI scores were 0-100, validator now enforces 1-10
    with engine.connect() as conn:
        for sql in DATA_FIXES:
            try:
                conn.execute(text(sql))
            except Exception as e:
                logger.warning(f"Data fix skipped: {e}")
        conn.commit()

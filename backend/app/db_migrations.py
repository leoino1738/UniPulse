"""Lightweight migration runner — ensures all required columns exist."""
import logging
from sqlalchemy import text
from models.base import engine

logger = logging.getLogger(__name__)

MIGRATIONS = [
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

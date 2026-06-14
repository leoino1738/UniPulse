"""E2E-only schema bootstrap.

Creates the database schema directly from the SQLModel metadata instead of
running the Alembic chain, because the chain currently does not apply cleanly to
a *fresh* database (two migrations both add ``generated_questions.set_id``, so
the second `ALTER TABLE ... ADD COLUMN` fails with DuplicateColumn). That bug
only surfaces on an empty DB — the incrementally-built dev DB never hits it —
and must be fixed before any fresh deploy that relies on `alembic upgrade head`.

For ephemeral E2E databases, creating tables from the models is sufficient and
deterministic. NOT for production.
"""

import main  # noqa: F401  — importing the app pulls in every router → model

from models.base import create_db_and_tables

if __name__ == "__main__":
    create_db_and_tables()
    print("E2E schema created from SQLModel metadata")

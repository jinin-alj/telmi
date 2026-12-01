"""add learner role

Revision ID: b7d41c2e9a10
Revises: 3f37cd39b1a5
Create Date: 2026-11-27 12:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b7d41c2e9a10"
down_revision: str | Sequence[str] | None = "3f37cd39b1a5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'learner'")


def downgrade() -> None:
    """Downgrade schema.

    Postgres can't remove one value from an enum, so the type is rebuilt without it. Learner
    accounts are deleted first, and their subjects, units and sessions go with them.
    """
    op.execute("DELETE FROM users WHERE role = 'learner'")
    op.execute("ALTER TYPE user_role RENAME TO user_role_old")
    op.execute("CREATE TYPE user_role AS ENUM ('student', 'teacher')")
    op.execute("ALTER TABLE users ALTER COLUMN role TYPE user_role USING role::text::user_role")
    op.execute("DROP TYPE user_role_old")

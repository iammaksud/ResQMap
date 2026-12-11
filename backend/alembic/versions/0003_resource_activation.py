"""Separate administrative activation from resource availability."""
from alembic import op
import sqlalchemy as sa

revision = "0003"
down_revision = "0002"


def upgrade():
    op.add_column("emergency_resources", sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()))
    resources = sa.table("emergency_resources", sa.column("is_active", sa.Boolean()), sa.column("deleted_at", sa.DateTime()))
    op.execute(resources.update().where(resources.c.deleted_at.is_not(None)).values(is_active=False))


def downgrade():
    op.drop_column("emergency_resources", "is_active")

"""Insert the public map categories, preserving previously seeded rows."""
from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"

CATEGORIES = {
    "resource_categories": {
        "shelter": "Emergency Shelter",
        "medical": "Medical Facility",
        "water": "Drinking-Water Point",
        "food": "Food Distribution Center",
        "charging": "Charging Station",
        "evacuation": "Evacuation Point",
    },
    "hazard_categories": {
        "flooded-road": "Flooded Road",
        "blocked-route": "Blocked Route",
        "damaged-bridge": "Damaged Bridge",
        "fire": "Fire",
        "unsafe-area": "Unsafe Area",
    },
}


def upgrade():
    connection = op.get_bind()
    for name, categories in CATEGORIES.items():
        table = sa.table(name, sa.column("slug"), sa.column("category_name"), sa.column("marker_icon"))
        existing = set(connection.scalars(sa.select(table.c.slug)))
        for slug, label in categories.items():
            if slug not in existing:
                connection.execute(table.insert().values(slug=slug, category_name=label, marker_icon=slug))


def downgrade():
    raise RuntimeError("Seed rows may be referenced by existing records.")

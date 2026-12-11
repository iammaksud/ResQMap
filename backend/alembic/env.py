from alembic import context
from app.database.session import engine
from app.database.base import Base
import app.models

migration_engine = context.config.attributes.get("engine", engine)
with migration_engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata, compare_type=True)
    with context.begin_transaction():
        context.run_migrations()

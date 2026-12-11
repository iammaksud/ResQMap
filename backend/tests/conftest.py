import os
import secrets

# Process-local test settings. Never read or write production credentials in tests.
os.environ.setdefault("DB_PASSWORD", secrets.token_urlsafe(24))
os.environ.setdefault("JWT_SECRET_KEY", secrets.token_urlsafe(48))

if os.environ.get("RESQMAP_TEST_MYSQL") != "1":
    os.environ["RESQMAP_TEST_SQLITE"] = "1"

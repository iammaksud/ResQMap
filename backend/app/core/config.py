"""Application configuration loaded from environment variables."""

from functools import lru_cache
from sqlalchemy import URL
from pydantic import SecretStr, Field

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central configuration for the ResQMap backend.

    Values are read from the ``.env`` file in the backend directory or from
    real OS environment variables (which take priority).
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = "ResQMap API"
    app_env: str = "development"
    app_debug: bool = True
    app_host: str = "127.0.0.1"
    app_port: int = 8000

    # Frontend CORS
    frontend_origin: str = "http://localhost:5173"

    # MySQL
    db_driver: str = "pymysql"
    db_host: str = "127.0.0.1"
    db_port: int = 3306
    db_user: str = "resqmap_user"
    db_password: SecretStr
    db_name: str = "resqmap_db"

    # JWT
    jwt_secret_key: SecretStr = Field(min_length=32)
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = Field(default=15, ge=1, le=60)

    # Uploads
    upload_dir: str = "uploads"
    max_image_size_mb: int = Field(default=5, ge=1, le=5)
    max_images_per_report: int = Field(default=5, ge=1, le=10)
    outdated_after_hours: int = Field(default=72, ge=1, le=8760)

    @property
    def database_url(self) -> URL:
        """Build a SQLAlchemy MySQL connection URL from individual settings."""
        return URL.create(
            "mysql+pymysql", username=self.db_user, password=self.db_password.get_secret_value(),
            host=self.db_host, port=self.db_port, database=self.db_name,
            query={"charset": "utf8mb4"},
        )

    @property
    def cors_origins(self) -> list[str]:
        """List of allowed CORS origins."""
        return [self.frontend_origin]

    @property
    def is_development(self) -> bool:
        return self.app_env == "development"


@lru_cache
def get_settings() -> Settings:
    """Return a cached :class:`Settings` instance."""
    return Settings()


settings = get_settings()

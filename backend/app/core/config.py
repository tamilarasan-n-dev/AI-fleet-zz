from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "AI Fleet Intelligence Platform"
    version: str = "1.0.0"
    debug: bool = True

    database_url: str = "postgresql://postgres:postgres@localhost:5432/fleet_intelligence"
    secret_key: str = "fleet-intelligence-super-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    SECRET_KEY: str = "change-this-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    DATABASE_URL: str = "postgresql://postgres:balmuzdak@localhost:5432/kazakhtelecom_db"

    # Mail.ru SMTP
    SMTP_HOST: str = "smtp.mail.ru"
    SMTP_PORT: int = 465
    SMTP_USER: Optional[str] = None     # заполни в .env: SMTP_USER=you@mail.ru
    SMTP_PASSWORD: Optional[str] = None  # заполни в .env: SMTP_PASSWORD=...

    # Загрузка файлов
    UPLOAD_DIR: str = "uploads"

    model_config = {"env_file": ".env"}


settings = Settings()

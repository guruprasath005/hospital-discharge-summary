from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    # Database (default: SQLite for zero-setup; set DATABASE_URL for PostgreSQL)
    DATABASE_URL: str = "sqlite+aiosqlite:///./data/document_search.db"
    DATABASE_TEST_URL: str = "sqlite+aiosqlite:///./data/document_search_test.db"

    # Application
    APP_NAME: str = "Document Search Engine"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    API_PREFIX: str = "/api/v1"

    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]

    # Search Configuration
    MAX_DOCUMENTS: int = 10000
    MIN_DOCUMENT_FREQUENCY: int = 1  # Use 1 for small corpora; 2+ filters out terms when you have few docs
    MAX_DOCUMENT_FREQUENCY: float = 1.0  # 1.0 = allow all; 0.9 filters out terms when you have 1 doc (100% > 90%)
    N_GRAM_RANGE: List[int] = [1, 2]
    TOP_K_RESULTS: int = 10

    # File Upload
    UPLOAD_DIRECTORY: str = "./data/documents"
    MAX_FILE_SIZE: int = 10485760  # 10MB
    ALLOWED_EXTENSIONS: List[str] = [".txt", ".pdf"]

    # NLP Settings
    USE_LEMMATIZATION: bool = True
    USE_SPACY: bool = True
    SPACY_MODEL: str = "en_core_web_sm"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # Ensure data directories exist
        os.makedirs(self.UPLOAD_DIRECTORY, exist_ok=True)
        if self.DATABASE_URL.startswith("sqlite"):
            db_dir = os.path.dirname(self.DATABASE_URL.replace("sqlite+aiosqlite:///", ""))
            if db_dir:
                os.makedirs(db_dir, exist_ok=True)


settings = Settings()

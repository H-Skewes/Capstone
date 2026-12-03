
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


class Settings:
    DATA_SOURCE = os.getenv("DATA_SOURCE", "mock").strip().lower()
    AZURE_SQL_CONNECTION_STRING = os.getenv("AZURE_SQL_CONNECTION_STRING", "")
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]
    SAMPLE_DATA_PATH = Path(__file__).resolve().parent / "data" / "sample_cases.json"


settings = Settings()

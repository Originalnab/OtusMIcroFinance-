import os
from pydantic import BaseModel

def _parse_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if raw:
        return [o.strip() for o in raw.split(",") if o.strip()]
    return [
        "http://localhost:5183",
        "http://127.0.0.1:5183",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "*",
    ]


class Settings(BaseModel):
    APP_NAME: str = "OTUS Micro Finance Backend API"
    API_V1_STR: str = "/api/v1"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./otus.db")
    SINGLE_BRANCH_NAME: str = "Accra Central Branch"
    SINGLE_BRANCH_ID: str = "branch-accra-01"
    MANAGER_APPROVAL_LIMIT_GHS: float = 15000.00
    PAYSTACK_SECRET_KEY: str = os.getenv("PAYSTACK_SECRET_KEY", "")
    PAYSTACK_BASE_URL: str = "https://api.paystack.co"
    CORS_ORIGINS: list[str] = _parse_cors_origins()

settings = Settings()

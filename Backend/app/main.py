from fastapi import FastAPI
from sqlalchemy import inspect
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.db.session import engine, Base, SessionLocal
from app.db.seed import seed_database
from app.api.v1.endpoints import api_router

# Initialize Database tables
Base.metadata.create_all(bind=engine)
with engine.begin() as connection:
    for table, column, column_type in (
        ("users", "password_hash", "VARCHAR"),
        ("users", "session_version", "INTEGER NOT NULL DEFAULT 0"),
        ("users", "recovery_digest", "VARCHAR"),
        ("users", "recovery_expires_at", "TIMESTAMP"),
        ("collections", "handover_reference", "VARCHAR"),
        ("financial_products", "repayment_options", "JSON"),
        ("financial_products", "scheduled_interest_rate", "FLOAT"),
        ("financial_products", "pricing_effective_on", "DATE"),
        ("financial_products", "fixed_interest_amount", "FLOAT"),
        ("loan_applications", "pricing_terms", "JSON"),
        ("loan_applications", "offer", "JSON"),
        ("loan_applications", "assignment_batch_id", "VARCHAR"),
        ("loan_applications", "assignment_group_total_pesewas", "INTEGER"),
        ("loan_applications", "assignment_group_id", "VARCHAR REFERENCES customer_groups(id)"),
        ("loans", "pricing_terms", "JSON"),
    ):
        if column not in {field["name"] for field in inspect(connection).get_columns(table)}:
            connection.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN {column} {column_type}")

# Seed initial Ghanaian records
with SessionLocal() as db:
    seed_database(db)

app = FastAPI(
    title=settings.APP_NAME,
    description="OTUS Micro Finance Phase 1 Single-Branch Operations API",
    version="1.1.0",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
)

# Set CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include v1 router
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health/live")
def health_live():
    return {"status": "ok", "app": settings.APP_NAME, "branch": settings.SINGLE_BRANCH_NAME}

@app.get("/")
def root():
    return {
        "message": "Welcome to OTUS Micro Finance API (Phase 1 MVP)",
        "docs": "/docs",
        "branch": settings.SINGLE_BRANCH_NAME,
    }

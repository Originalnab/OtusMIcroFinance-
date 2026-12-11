import base64
import hashlib
import hmac
import json
import os
import secrets
import time

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.models import Customer, User

DEMO_AUTH = os.getenv("OTUS_DEMO_AUTH") == "1"
SIGNING_KEY = os.getenv("OTUS_SESSION_SECRET", "").encode()
if DEMO_AUTH and not SIGNING_KEY:
    SIGNING_KEY = secrets.token_bytes(32)

bearer = HTTPBearer(auto_error=False)


def verify_password(identifier, password):
    record = json.loads(os.getenv("OTUS_PASSWORD_HASHES", "{}")).get(identifier, "")
    try:
        salt, expected = record.split(":")
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600_000)
        return hmac.compare_digest(actual, bytes.fromhex(expected))
    except ValueError:
        return False


def issue_session(user_id):
    if len(SIGNING_KEY) < 32:
        raise HTTPException(503, "Session authentication is not configured")
    payload = base64.urlsafe_b64encode(json.dumps({"sub": user_id, "exp": int(time.time()) + 8 * 3600}).encode())
    signature = hmac.digest(SIGNING_KEY, payload, "sha256").hex()
    return payload.decode() + "." + signature


def current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
):
    try:
        if not credentials or len(SIGNING_KEY) < 32:
            raise ValueError
        payload, signature = credentials.credentials.split(".", 1)
        expected = hmac.digest(SIGNING_KEY, payload.encode(), "sha256").hex()
        if not hmac.compare_digest(signature, expected):
            raise ValueError
        claims = json.loads(base64.urlsafe_b64decode(payload))
        if claims["exp"] <= time.time():
            raise ValueError
        user = db.get(User, claims["sub"])
        if user and user.is_active:
            return user
    except (ValueError, KeyError, TypeError):
        pass
    raise HTTPException(401, "Sign in to continue", headers={"WWW-Authenticate": "Bearer"})


def require_roles(*roles):
    def check(user: User = Depends(current_user)):
        if user.role not in roles:
            raise HTTPException(403, "Your role cannot perform this action")
        return user
    return check


def customer_for_user(db, user):
    return db.query(Customer).filter_by(user_id=user.id).first()

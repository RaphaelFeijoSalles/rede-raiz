import hashlib
import os
import secrets
import time
from collections import defaultdict, deque
from datetime import timedelta
from threading import Lock

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy import delete
from sqlalchemy.orm import Session

from .database import get_db
from .models import Session as LoginSession
from .models import User, now

hasher = PasswordHasher()
COOKIE_SECURE = (
    os.getenv("RR_COOKIE_SECURE", "").lower() in ("1", "true") or os.getenv("RR_ENV") == "production"
)
COOKIE_NAME = "rr_session"
SESSION_SECONDS = 7 * 86400
DUMMY_HASH = hasher.hash(secrets.token_urlsafe(32))
_attempts = defaultdict(deque)
_lock = Lock()


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def verify_password(hash_value, password):
    try:
        return hasher.verify(hash_value, password)
    except (VerificationError, InvalidHashError):
        return False


def rate_limit(request, phone):
    current = time.monotonic()
    keys = [("ip", request.client.host if request.client else "unknown"), ("phone", phone)]
    with _lock:
        for key in list(_attempts):
            while _attempts[key] and _attempts[key][0] < current - 900:
                _attempts[key].popleft()
            if not _attempts[key]:
                del _attempts[key]
        if any(len(_attempts[k]) >= (30 if k[0] == "ip" else 8) for k in keys):
            raise HTTPException(
                429, "Muitas tentativas. Tente novamente mais tarde.", headers={"Retry-After": "900"}
            )
        for key in keys:
            _attempts[key].append(current)


def session_for(request, db):
    token = request.cookies.get(COOKIE_NAME, "")
    if not token or len(token) > 128:
        return None
    session = db.get(LoginSession, digest(token))
    if session and session.expires_at > now():
        return session
    return None


def current_user(request: Request, db: Session = Depends(get_db)):
    session = session_for(request, db)
    if not session:
        raise HTTPException(401, "Entre na sua conta para continuar")
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        csrf = request.headers.get("X-CSRF-Token", "")
        if not csrf.isascii() or len(csrf) > 128 or not secrets.compare_digest(csrf, session.csrf_token):
            raise HTTPException(403, "Token de segurança inválido. Atualize a página.")
    return db.get(User, session.user_id)


def issue_session(response: Response, user, db, request=None):
    if request:
        old = session_for(request, db)
        if old:
            db.delete(old)
    db.execute(delete(LoginSession).where(LoginSession.expires_at < now()))
    token, csrf = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
    db.add(
        LoginSession(
            token_hash=digest(token),
            user_id=user.id,
            csrf_token=csrf,
            expires_at=now() + timedelta(seconds=SESSION_SECONDS),
        )
    )
    db.commit()
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=SESSION_SECONDS,
        path="/",
    )
    return {"user": private_user(user), "csrf_token": csrf}


def private_user(user):
    return {key: getattr(user, key) for key in ("id", "name", "phone", "location")}

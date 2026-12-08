import logging
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import OperationalError
from starlette.middleware.base import BaseHTTPMiddleware

from .routes import router

DEFAULT_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8443,http://127.0.0.1:8443,https://localhost:8443,https://127.0.0.1:8443"
ALLOWED_ORIGINS = [
    value.strip().rstrip("/")
    for value in os.getenv("RR_ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(",")
    if value.strip()
]
if "*" in ALLOWED_ORIGINS:
    raise RuntimeError("RR_ALLOWED_ORIGINS deve listar origens explícitas")
MAX_BODY = 32768
MAX_PRODUCT_BODY = 2900000


class RequestSafety(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            origin = request.headers.get("origin")
            # Same-origin reverse proxy and explicit development frontends only.
            if (
                origin
                and origin.rstrip("/") not in ALLOWED_ORIGINS
                and origin.rstrip("/") != str(request.base_url).rstrip("/")
            ):
                return JSONResponse({"detail": "Origem não autorizada"}, status_code=403)
            if request.headers.get("sec-fetch-site") == "cross-site":
                return JSONResponse({"detail": "Origem não autorizada"}, status_code=403)
            path = request.url.path
            limit = (
                MAX_PRODUCT_BODY
                if (request.method == "POST" and path == "/api/products")
                or (request.method == "PATCH" and path.startswith("/api/products/"))
                else MAX_BODY
            )
            content_length = request.headers.get("content-length", "0")
            if not content_length.isdigit() or int(content_length) > limit:
                return JSONResponse({"detail": "Corpo da solicitação muito grande"}, status_code=413)
            # Count chunks, including requests without Content-Length.
            body = bytearray()
            async for chunk in request.stream():
                if len(body) + len(chunk) > limit:
                    return JSONResponse({"detail": "Corpo da solicitação muito grande"}, status_code=413)
                body.extend(chunk)
            request._body = bytes(body)
            if body and request.headers.get("content-type", "").split(";")[0] != "application/json":
                return JSONResponse({"detail": "Use application/json"}, status_code=415)
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        if "/auth/" in request.url.path or "/proposals" in request.url.path:
            response.headers["Cache-Control"] = "no-store"
        return response


app = FastAPI(title="Rede Raiz", version="1.0.0")
app.add_middleware(RequestSafety)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
)
app.include_router(router)


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    return JSONResponse(
        {"detail": "Dados inválidos. Verifique os campos e tente novamente."}, status_code=422
    )


@app.exception_handler(OperationalError)
async def database_error(request, exc):
    logging.getLogger(__name__).exception("Falha no banco de dados")
    return JSONResponse({"detail": "Serviço temporariamente indisponível. Tente novamente."}, status_code=503)


@app.exception_handler(HTTPException)
async def http_error(request, exc):
    return JSONResponse({"detail": str(exc.detail)}, status_code=exc.status_code, headers=exc.headers)


# Optional same-origin frontend for hosted demos; API routes retain precedence.
frontend_dist = os.getenv("RR_FRONTEND_DIR")
if frontend_dist:
    app.mount("/", StaticFiles(directory=Path(frontend_dist), html=True), name="frontend")

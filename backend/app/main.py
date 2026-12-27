import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from app.api.v1.router import api_router
from app.api.v1.storage import serve_storage_file
from app.core.middleware import RateLimitMiddleware, VisitorLogMiddleware
from app.config import settings
from app.seed import sync_seed_database

logging.basicConfig(level=settings.LOG_LEVEL)

fastapi_app = FastAPI(
    title="Terrabyte Academy API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

try:
    sync_seed_database()
except Exception:
    pass

fastapi_app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.trusted_hosts)
fastapi_app.add_middleware(GZipMiddleware, minimum_size=500)
fastapi_app.add_middleware(RateLimitMiddleware)
fastapi_app.add_middleware(VisitorLogMiddleware)

fastapi_app.include_router(api_router, prefix="/api/v1")
fastapi_app.add_api_route(
    "/storage/{storage_key:path}",
    serve_storage_file,
    methods=["GET"],
    name="serve_public_storage_file",
)


@fastapi_app.get("/health")
def health_check():
    return {"status": "ok", "service": "Terrabyte Academy"}

var = "Hello, world in the backend"

@fastapi_app.get("/check")
def check():
    return{ f"{var}Yess the backend is firing as expected": "ok", "service": "Terrabyte Academy"}


application = CORSMiddleware(
    app=fastapi_app,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app = application

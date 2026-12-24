import logging
import time
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

logger = logging.getLogger("app.middleware")


def get_client_ip(request: Request) -> str:
    """Best-effort real client IP.

    In production, requests reach uvicorn through Cloudflare and Render's proxy, so
    ``request.client.host`` is the proxy's address and would make every visitor look like the
    same client. Cloudflare overwrites ``CF-Connecting-IP`` with the true visitor address.
    """
    for header in ("cf-connecting-ip", "true-client-ip"):
        value = request.headers.get(header, "").strip()
        if value:
            return value
    forwarded_for = request.headers.get("x-forwarded-for", "")
    if forwarded_for:
        first = forwarded_for.split(",")[0].strip()
        if first:
            return first
    return request.client.host if request.client else "unknown"


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, calls_per_minute: int = 120):
        super().__init__(app)
        self.calls_per_minute = calls_per_minute
        self._store: dict = {}

    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS":  # CORS preflights are free and must never be throttled
            return await call_next(request)
        client_ip = get_client_ip(request)
        now = time.time()
        window_start = now - 60
        if len(self._store) > 10_000:  # drop idle clients so memory can't grow without bound
            self._store = {ip: hits for ip, hits in self._store.items() if hits and hits[-1] > window_start}
        self._store[client_ip] = [t for t in self._store.get(client_ip, []) if t > window_start]
        if len(self._store[client_ip]) >= self.calls_per_minute:
            from starlette.responses import JSONResponse
            return JSONResponse({"detail": "Rate limit exceeded. Try again in a minute."}, status_code=429)
        self._store[client_ip].append(now)
        return await call_next(request)


class VisitorLogMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        client_ip = get_client_ip(request)
        response = await call_next(request)
        logger.info(
            "%s %s %s %s",
            client_ip,
            request.method,
            request.url.path,
            response.status_code,
        )
        return response

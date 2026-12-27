import time

import pytest
from fastapi.testclient import TestClient
from fastapi.routing import APIRoute

from app.main import fastapi_app as api_app, application
from app.core.cache import TTLCache
from app.core.security import create_refresh_token, decode_token, is_token_revoked, revoke_token


def test_revoked_refresh_tokens_are_rejected():
    token = create_refresh_token("user-123")

    assert is_token_revoked(token) is False

    revoke_token(token)

    assert is_token_revoked(token) is True

    with pytest.raises(ValueError):
        decode_token(token)


def test_ttl_cache_expires_entries_after_their_ttl():
    cache = TTLCache(ttl_seconds=0.05)
    cache.set("greeting", "hello")

    assert cache.get("greeting") == "hello"

    time.sleep(0.1)

    assert cache.get("greeting") is None


def test_unhandled_errors_keep_cors_headers():
    async def fail_request():
        raise RuntimeError("test server error")

    route = APIRoute("/_test/server-error", fail_request, methods=["GET"])
    api_app.router.routes.append(route)
    try:
        with TestClient(application, raise_server_exceptions=False) as client:
            response = client.get(
                "/_test/server-error",
                headers={"Origin": "https://academy.terrabyte.ng"},
            )
    finally:
        api_app.router.routes.remove(route)

    assert response.status_code == 500
    assert response.headers["access-control-allow-origin"] == "https://academy.terrabyte.ng"

import asyncio

import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.api.v1 import auth as auth_api
from app.config import settings
from app.database import Base, get_db
from app.main import fastapi_app as app
from app.models.user import Role, User


@pytest.fixture
def google_auth_client():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")

    async def setup_database():
        async with engine.begin() as connection:
            await connection.run_sync(
                lambda sync_connection: Base.metadata.create_all(
                    sync_connection,
                    tables=[Role.__table__, User.__table__],
                )
            )
        session_factory = async_sessionmaker(engine, expire_on_commit=False)
        async with session_factory() as session:
            admin_role = Role(name="super_admin")
            session.add_all([Role(name="student"), admin_role])
            session.add(
                User(
                    email="existing-admin@example.com",
                    password_hash="not-used-by-google-login",
                    first_name="Existing",
                    last_name="Admin",
                    role=admin_role,
                    is_verified=False,
                )
            )
            await session.commit()
        return session_factory

    session_factory = asyncio.run(setup_database())

    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        asyncio.run(engine.dispose())


def test_google_oauth_provisions_student_and_preserves_existing_admin(
    google_auth_client,
    monkeypatch,
):
    profiles = {
        "verified-google-token": {
            "email": "new.student@example.com",
            "first_name": "New",
            "last_name": "Student",
            "avatar_url": "https://images.example.com/student.jpg",
        },
        "verified-admin-token": {
            "email": "existing-admin@example.com",
            "first_name": "Google",
            "last_name": "Account",
            "avatar_url": None,
        },
    }

    async def verified_identity(access_token: str):
        return profiles[access_token]

    monkeypatch.setattr(auth_api, "verify_supabase_google_access_token", verified_identity)

    student_response = google_auth_client.post(
        "/api/v1/auth/google",
        json={"access_token": "verified-google-token"},
    )
    assert student_response.status_code == 200
    student_session = student_response.json()
    assert student_session["user"]["role"]["name"] == "student"
    assert student_session["user"]["is_verified"] is True

    profile_response = google_auth_client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {student_session['access_token']}"},
    )
    assert profile_response.status_code == 200
    assert profile_response.json()["email"] == "new.student@example.com"

    admin_response = google_auth_client.post(
        "/api/v1/auth/google",
        json={"access_token": "verified-admin-token"},
    )
    assert admin_response.status_code == 200
    assert admin_response.json()["user"]["role"]["name"] == "super_admin"
    assert admin_response.json()["user"]["first_name"] == "Existing"


@pytest.mark.parametrize(
    ("identity", "expected_status"),
    [
        (
            {
                "email": "student@example.com",
                "app_metadata": {"providers": ["google"]},
                "user_metadata": {"email_verified": True},
            },
            200,
        ),
        (
            {
                "email": "student@example.com",
                "app_metadata": {"providers": ["email"]},
                "user_metadata": {"email_verified": True},
            },
            403,
        ),
        (
            {
                "email": "student@example.com",
                "app_metadata": {"providers": ["google"]},
                "user_metadata": {"email_verified": False},
            },
            401,
        ),
    ],
)
def test_supabase_token_verification_checks_google_provider_and_email(
    identity,
    expected_status,
    monkeypatch,
):
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://project.supabase.co")
    monkeypatch.setattr(settings, "SUPABASE_ANON_KEY", "public-anon-key")

    def respond(request: httpx.Request):
        assert request.url.path == "/auth/v1/user"
        assert request.headers["apikey"] == "public-anon-key"
        assert request.headers["authorization"] == "Bearer test-access-token"
        return httpx.Response(200, json=identity)

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
            try:
                result = await auth_api.verify_supabase_google_access_token(
                    "test-access-token",
                    client=client,
                )
            except HTTPException as error:
                assert error.status_code == expected_status
            else:
                assert expected_status == 200
                assert result["email"] == "student@example.com"
                assert result["first_name"] == "student"
                assert result["last_name"] == "Student"

    asyncio.run(run())

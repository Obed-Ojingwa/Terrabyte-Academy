import asyncio
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.api import deps
from app.api.v1.users import list_users
from app.database import Base
from app.models.user import Role, User
from app.schemas.auth import LoginRequest, RegisterRequest, UserUpdateRequest
from app.services.auth_service import AuthService


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_missing_bearer_token_returns_401():
    async def run():
        with pytest.raises(HTTPException) as error:
            await deps.get_current_user(credentials=None, db=None)

        assert error.value.status_code == 401
        assert error.value.headers["WWW-Authenticate"] == "Bearer"

    asyncio.run(run())


def test_student_profile_fields_are_trimmed_and_can_be_cleared():
    updated = UserUpdateRequest(
        phone=" +2348012345678 ",
        location=" Lagos ",
        country=" Nigeria ",
    )
    cleared = UserUpdateRequest(location="")

    assert updated.phone == "+2348012345678"
    assert updated.location == "Lagos"
    assert updated.country == "Nigeria"
    assert "location" in cleared.model_fields_set
    assert cleared.location is None


@pytest.mark.parametrize("origin", ["http://127.0.0.1:3000", "https://academy.terrabyte.ng"])
def test_register_preflight_allows_configured_frontends(client, origin):
    response = client.options(
        "/api/v1/auth/register",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def test_homepage_hero_setting_is_publicly_readable(client):
    response = client.get("/api/v1/admin/settings/homepage-hero-image")

    assert response.status_code == 200
    assert "url" in response.json()


def test_student_can_register_sign_in_and_be_seen_by_admin_roles():
    async def run():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as connection:
            await connection.run_sync(
                lambda sync_connection: Base.metadata.create_all(
                    sync_connection,
                    tables=[Role.__table__, User.__table__],
                )
            )

        session_factory = async_sessionmaker(engine, expire_on_commit=False)
        async with session_factory() as session:
            student_role = Role(name="student")
            admin_role = Role(name="admin")
            super_admin_role = Role(name="super_admin")
            session.add_all([student_role, admin_role, super_admin_role])
            await session.commit()

            auth = AuthService(session)
            registered = await auth.register(
                RegisterRequest(
                    email="new-student@example.com",
                    password="test-password-123",
                    first_name="New",
                    last_name="Student",
                    phone=" +2348012345678 ",
                    location=" Lagos, Lagos State ",
                    country=" Nigeria ",
                )
            )
            signed_in = await auth.login(
                LoginRequest(email="new-student@example.com", password="test-password-123")
            )

            assert registered.user.role.name == "student"
            assert registered.user.phone == "+2348012345678"
            assert registered.user.location == "Lagos, Lagos State"
            assert registered.user.country == "Nigeria"
            assert signed_in.user.id == registered.user.id

            for role in (admin_role, super_admin_role):
                viewer = SimpleNamespace(role=role)
                assert await deps.require_admin(current_user=viewer) is viewer
                users_response = await list_users(current_user=viewer, db=session)
                student = next(user for user in users_response["items"] if user["id"] == registered.user.id)
                assert student["email"] == "new-student@example.com"
                assert student["phone"] == "+2348012345678"
                assert student["location"] == "Lagos, Lagos State"
                assert student["country"] == "Nigeria"
                assert student["role"]["name"] == "student"
                assert student["created_at"] is not None

        await engine.dispose()

    asyncio.run(run())

import asyncio
from types import SimpleNamespace

import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.api import deps
from app.api.v1.users import list_users
from app.database import Base
from app.models.user import Role, User
from app.schemas.auth import LoginRequest, RegisterRequest
from app.services.auth_service import AuthService


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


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
                )
            )
            signed_in = await auth.login(
                LoginRequest(email="new-student@example.com", password="test-password-123")
            )

            assert registered.user.role.name == "student"
            assert signed_in.user.id == registered.user.id

            for role in (admin_role, super_admin_role):
                viewer = SimpleNamespace(role=role)
                assert await deps.require_admin(current_user=viewer) is viewer
                users_response = await list_users(current_user=viewer, db=session)
                student = next(user for user in users_response["items"] if user["id"] == registered.user.id)
                assert student["email"] == "new-student@example.com"
                assert student["role"]["name"] == "student"
                assert student["created_at"] is not None

        await engine.dispose()

    asyncio.run(run())

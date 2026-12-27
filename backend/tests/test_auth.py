import asyncio
from types import SimpleNamespace

import pytest
from fastapi import BackgroundTasks, HTTPException
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.api import deps
from app.api.v1 import auth as auth_api
from app.api.v1.users import list_users
from app.config import settings
from app.database import Base
from app.models.user import Role, User
from app.schemas.auth import GoogleOAuthRequest, LoginRequest, RegisterRequest, UserUpdateRequest
from app.services import email_service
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


@pytest.mark.parametrize("path", ["/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/events"])
@pytest.mark.parametrize("origin", ["http://127.0.0.1:3000", "https://academy.terrabyte.ng"])
def test_preflight_allows_configured_frontends_and_api_paths(client, path, origin):
    response = client.options(
        path,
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
            google_account, google_created = await auth.login_with_google_identity(
                email="new-google-student@example.com",
                first_name="Google",
                last_name="Student",
                avatar_url=None,
            )
            google_returning_account, google_created_again = await auth.login_with_google_identity(
                email="new-google-student@example.com",
                first_name="Google",
                last_name="Student",
                avatar_url=None,
            )

            assert registered.user.role.name == "student"
            assert registered.user.phone == "+2348012345678"
            assert registered.user.location == "Lagos, Lagos State"
            assert registered.user.country == "Nigeria"
            assert signed_in.user.id == registered.user.id
            assert google_created
            assert not google_created_again
            assert google_returning_account.user.id == google_account.user.id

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


def test_registration_endpoint_schedules_confirmation_email(monkeypatch):
    session = SimpleNamespace(
        user=SimpleNamespace(email="new@example.com", first_name="Ada")
    )

    class FakeAuthService:
        def __init__(self, db):
            pass

        async def register(self, payload):
            return session

    monkeypatch.setattr(auth_api, "AuthService", FakeAuthService)
    background_tasks = BackgroundTasks()
    payload = RegisterRequest(
        email="new@example.com",
        password="test-password-123",
        first_name="Ada",
        last_name="Lovelace",
        phone="+2348012345678",
        location="Lagos",
        country="Nigeria",
    )

    result = asyncio.run(auth_api.register(payload, background_tasks, db=None))

    assert result is session
    assert len(background_tasks.tasks) == 1
    assert background_tasks.tasks[0].args == ("new@example.com", "Ada")


@pytest.mark.parametrize("created", [True, False])
def test_google_login_sends_welcome_email_only_for_new_accounts(monkeypatch, created):
    session = SimpleNamespace(
        user=SimpleNamespace(email="google@example.com", first_name="Grace")
    )

    async def verify_google_token(access_token):
        return {
            "email": "google@example.com",
            "first_name": "Grace",
            "last_name": "Hopper",
            "avatar_url": None,
        }

    class FakeAuthService:
        def __init__(self, db):
            pass

        async def login_with_google_identity(self, **identity):
            return session, created

    monkeypatch.setattr(auth_api, "verify_supabase_google_access_token", verify_google_token)
    monkeypatch.setattr(auth_api, "AuthService", FakeAuthService)
    background_tasks = BackgroundTasks()

    result = asyncio.run(
        auth_api.google_login(
            GoogleOAuthRequest(access_token="x" * 20),
            background_tasks,
            db=None,
        )
    )

    assert result is session
    assert len(background_tasks.tasks) == int(created)
    if created:
        assert background_tasks.tasks[0].args == ("google@example.com", "Grace")


def test_confirmation_emails_render_and_send_through_configured_smtp(monkeypatch):
    sent_messages = []
    connection_events = []

    class FakeSMTP:
        def __init__(self, host, port, timeout):
            connection_events.append(("connect", host, port, timeout))

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return None

        def ehlo(self):
            connection_events.append(("ehlo",))

        def starttls(self):
            connection_events.append(("starttls",))

        def login(self, username, password):
            connection_events.append(("login", username, password))

        def send_message(self, message):
            sent_messages.append(message)

    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(settings, "SMTP_PORT", 587)
    monkeypatch.setattr(settings, "SMTP_USER", "mailer@example.com")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "configured-test-password")
    monkeypatch.setattr(settings, "FROM_EMAIL", "academy@example.com")
    monkeypatch.setattr(settings, "FRONTEND_BASE_URL", "https://academy.example.com")
    monkeypatch.setattr(email_service.smtplib, "SMTP", FakeSMTP)

    email_service.send_registration_confirmation_email("new@example.com", "Ada")
    email_service.send_course_application_confirmation_email(
        "new@example.com",
        "Ada",
        "<GIS Fundamentals>",
        "online",
    )

    assert len(sent_messages) == 2
    assert sent_messages[0]["To"] == "new@example.com"
    assert sent_messages[0]["Subject"] == "Your Terrabyte Academy account is ready"
    assert "Ada" in sent_messages[0].get_body(preferencelist=("plain",)).get_content()
    assert sent_messages[1]["Subject"] == "We received your application for <GIS Fundamentals>"
    assert "Our team will review it" in sent_messages[1].get_body(preferencelist=("plain",)).get_content()
    html_body = sent_messages[1].get_body(preferencelist=("html",)).get_content()
    assert "&lt;GIS Fundamentals&gt;" in html_body
    assert "not yet approved" in html_body.lower()
    assert ("starttls",) in connection_events
    assert ("login", "mailer@example.com", "configured-test-password") in connection_events

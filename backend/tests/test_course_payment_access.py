import asyncio
from types import SimpleNamespace
from datetime import datetime
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy.dialects import postgresql
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.api.v1.storage import serve_storage_file
from app.database import Base
from app.models.course import Course, Lesson, Material, Module
from app.models.enrollment import Enrollment
from app.models.user import Role, User
from app.services.course_access_service import require_course_access
from app.services.course_service import CourseService, _course_catalog_response


class FakeResult:
    def __init__(self, value):
        self.value = value

    def scalar_one_or_none(self):
        return self.value


class FakeDB:
    def __init__(self, *results):
        self.results = list(results)
        self.statements = []

    async def execute(self, statement):
        self.statements.append(statement)
        return self.results.pop(0)


class FakeScalarsResult:
    def scalars(self):
        return self

    def all(self):
        return []


def test_pending_student_cannot_access_course_material():
    student = SimpleNamespace(id=uuid4(), role=SimpleNamespace(name="student"))
    db = FakeDB(FakeResult(None))

    with pytest.raises(HTTPException) as error:
        asyncio.run(require_course_access(db, student, uuid4()))

    assert error.value.status_code == 403
    assert "locked until payment is approved" in error.value.detail


def test_popular_courses_aggregate_enrollments_before_loading_tutor():
    db = FakeDB(FakeScalarsResult(), FakeScalarsResult())

    courses = asyncio.run(CourseService(db).list_popular_courses())

    assert courses == []
    sql = str(db.statements[0].compile(dialect=postgresql.dialect()))
    assert "GROUP BY enrollments.course_id" in sql
    assert "GROUP BY courses.id" not in sql
    assert "ORDER BY anon_1.enrollment_count DESC" in sql


def test_popular_courses_eager_load_response_relationships():
    async def run():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tables = [
            Role.__table__,
            User.__table__,
            Course.__table__,
            Module.__table__,
            Lesson.__table__,
            Material.__table__,
            Enrollment.__table__,
        ]
        async with engine.begin() as connection:
            await connection.run_sync(lambda sync_connection: Base.metadata.create_all(sync_connection, tables=tables))

        session_factory = async_sessionmaker(engine, expire_on_commit=False)
        async with session_factory() as session:
            role = Role(name="tutor")
            tutor = User(
                email="tutor@example.com",
                password_hash="test-hash",
                first_name="Ada",
                last_name="Lovelace",
                role=role,
            )
            lesson = Lesson(title="Getting started", position=1)
            course = Course(
                title="GIS Fundamentals",
                slug="gis-fundamentals",
                mode="online",
                is_published=True,
                tutor=tutor,
                modules=[Module(title="Introduction", position=1, lessons=[lesson])],
            )
            session.add(course)
            await session.flush()
            session.add(
                Enrollment(
                    student_id=tutor.id,
                    course_id=course.id,
                    mode="online",
                    status="active",
                )
            )
            await session.commit()

            courses = await CourseService(session).list_popular_courses()

            assert courses[0].modules[0].lessons[0].title == "Getting started"

        await engine.dispose()

    asyncio.run(run())


def test_active_enrollment_grants_course_access():
    student = SimpleNamespace(id=uuid4(), role=SimpleNamespace(name="student"))
    db = FakeDB(FakeResult(uuid4()))

    asyncio.run(require_course_access(db, student, uuid4()))


def test_material_storage_url_requires_authentication():
    with pytest.raises(HTTPException) as error:
        asyncio.run(serve_storage_file("materials/course/lesson/file.pdf", None, FakeDB()))

    assert error.value.status_code == 401


def test_public_storage_assets_remain_available_without_login(monkeypatch):
    class FakeStorage:
        def download_file(self, key):
            assert key == "avatars/student/profile.png"
            return b"image"

    monkeypatch.setattr("app.api.v1.storage.StorageService", FakeStorage)
    response = asyncio.run(serve_storage_file("avatars/student/profile.png", None, FakeDB()))

    assert response.body == b"image"
    assert response.media_type == "image/png"


def test_public_course_catalog_never_returns_material_urls():
    material = SimpleNamespace(
        id=uuid4(),
        lesson_id=uuid4(),
        title="Lesson PDF",
        type="application/pdf",
        s3_key="materials/private/lesson.pdf",
        url="https://storage.example/private/lesson.pdf",
        is_downloadable=True,
        size_bytes=1024,
        created_at=datetime.utcnow(),
    )
    lesson = SimpleNamespace(
        id=uuid4(),
        title="Lesson",
        position=0,
        duration_min=30,
        is_preview=False,
        is_completed=False,
        materials=[material],
    )
    module = SimpleNamespace(id=uuid4(), title="Module", position=0, lessons=[lesson])
    course = SimpleNamespace(
        id=uuid4(),
        title="Course",
        slug="course",
        description="Course description",
        thumbnail_url=None,
        price=50000,
        mode="online",
        category="Technology",
        level="beginner",
        duration_weeks=4,
        start_date=None,
        end_date=None,
        requirements=["Basic computer skills"],
        learning_outcomes=["Create a GIS map"],
        topics=["Coordinate systems"],
        course_outline=[{"title": "Module 1", "topics": ["GIS concepts"]}],
        is_published=True,
        tutor=None,
        modules=[module],
        created_at=datetime.utcnow(),
    )

    response = _course_catalog_response(course)

    assert response.description == "Course description"
    assert response.requirements == ["Basic computer skills"]
    assert response.learning_outcomes == ["Create a GIS map"]
    assert response.course_outline[0].title == "Module 1"
    assert response.modules[0].lessons[0].materials == []

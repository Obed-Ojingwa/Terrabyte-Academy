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
from app.schemas.course import CourseCreate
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
    assert "LEFT OUTER JOIN" in sql
    assert "coalesce(anon_1.enrollment_count" in sql.lower()


def test_course_creation_catalog_listing_details_and_featured_flow():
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
            admin_role = Role(name="admin")
            admin = User(
                email="admin@example.com",
                password_hash="test-hash",
                first_name="Grace",
                last_name="Hopper",
                role=admin_role,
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
            draft_course = Course(
                title="Unpublished draft",
                slug="unpublished-draft",
                mode="online",
                is_published=False,
            )
            legacy_physical_course = Course(
                title="Legacy offline course",
                slug="legacy-offline-course",
                mode="offline",
                is_published=True,
            )
            session.add_all([course, draft_course, legacy_physical_course, admin])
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

            service = CourseService(session)
            created_course = await service.create_course(
                CourseCreate(title="New GIS Course", mode="online", is_published=True),
                admin,
            )
            featured = await service.list_popular_courses()
            catalog = await service.list_courses(
                search=None,
                category=None,
                mode=None,
                level=None,
                sort_by=None,
                page=1,
                page_size=10,
            )
            details = await service.get_course(course.id)
            manageable = await service.list_manageable_courses(admin)
            physical_catalog = await service.list_courses(
                search=None,
                category=None,
                mode="physical",
                level=None,
                sort_by=None,
                page=1,
                page_size=10,
            )
            legacy_details = await service.get_course(legacy_physical_course.id)
            filters = await service.get_course_filters()

            assert {item.id for item in featured} == {course.id, created_course.id, legacy_physical_course.id}
            assert catalog.total == 3
            assert {item.id for item in catalog.items} == {course.id, created_course.id, legacy_physical_course.id}
            assert details.modules[0].lessons[0].title == "Getting started"
            assert {item.id for item in manageable} == {course.id, created_course.id, draft_course.id, legacy_physical_course.id}
            assert [item.id for item in physical_catalog.items] == [legacy_physical_course.id]
            assert legacy_details.mode == "physical"
            assert "physical" in filters["modes"]
            assert "offline" not in filters["modes"]
            with pytest.raises(HTTPException) as error:
                await service.get_course(draft_course.id)
            assert error.value.status_code == 404

        await engine.dispose()

    asyncio.run(run())


def test_course_mode_values_normalize_offline_legacy_alias():
    from app.schemas.course import CourseCreate, CourseUpdate

    assert CourseCreate(title="In-person GIS", mode="offline").mode == "physical"
    assert CourseUpdate(mode="offline").mode == "physical"

    with pytest.raises(ValueError):
        CourseCreate(title="Unsupported delivery", mode="hybrid")
    with pytest.raises(ValueError):
        CourseCreate(title="Invalid delivery", mode=42)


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

import asyncio

from app.services.analytics_service import AnalyticsService
from app.services.notification_service import NotificationService


class FakeResult:
    def __init__(self, value):
        self._value = value

    def scalar(self):
        return self._value

    def scalar_one_or_none(self):
        return self._value


class FakeDB:
    def __init__(self, values=None):
        self._values = list(values or [])
        self.added = []

    async def execute(self, query):
        if not self._values:
            return FakeResult(None)
        return FakeResult(self._values.pop(0))

    def add(self, obj):
        self.added.append(obj)

    async def commit(self):
        return None


def test_admin_stats_include_revenue_series_and_recent_activity():
    from datetime import datetime, timedelta

    from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

    from app.database import Base
    from app.models.certificate import Certificate
    from app.models.course import Course
    from app.models.enrollment import Enrollment
    from app.models.payment import Payment
    from app.models.user import Role, User

    async def run():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

        async with async_sessionmaker(engine, expire_on_commit=False)() as session:
            student, admin, super_admin = Role(name="student"), Role(name="admin"), Role(name="super_admin")
            session.add_all([student, admin, super_admin])
            await session.flush()
            now = datetime.utcnow()
            users = [
                User(email=f"s{i}@x.com", password_hash="x", first_name=f"S{i}", last_name="L", role_id=student.id, created_at=now - timedelta(days=i))
                for i in range(6)
            ] + [
                User(email="a@x.com", password_hash="x", first_name="A", last_name="L", role_id=admin.id, created_at=now - timedelta(days=30)),
                User(email="sa@x.com", password_hash="x", first_name="SA", last_name="L", role_id=super_admin.id, created_at=now - timedelta(days=31)),
            ]
            session.add_all(users)
            course = Course(title="GIS", slug="gis", mode="online")
            session.add_all([course, Course(title="Py", slug="py", mode="online")])
            await session.flush()
            session.add_all([
                Payment(amount=1000, gateway="paystack", status="success"),
                Payment(amount=1500, gateway="paystack", status="success"),
                Payment(amount=9999, gateway="paystack", status="failed"),
                Certificate(student_id=users[0].id, course_id=course.id, certificate_number="C1", status="issued"),
                Certificate(student_id=users[1].id, course_id=course.id, certificate_number="C2", status="pending"),
                Enrollment(student_id=users[0].id, course_id=course.id, mode="online", status="active"),
                Enrollment(student_id=users[1].id, course_id=course.id, mode="online", status="completed"),
            ])
            await session.commit()

            return await AnalyticsService(session).get_admin_stats()

    stats = asyncio.run(run())

    assert stats["total_students"] == 6
    assert stats["total_courses"] == 2
    assert stats["total_revenue"] == 2500.0
    assert stats["certificates_issued"] == 1
    assert stats["pending_reviews"] == 1
    assert stats["active_enrollments"] == 1
    assert stats["admin_users"] == 2
    assert [user["email"] for user in stats["recent_users"]] == [f"s{i}@x.com" for i in range(5)]
    assert len(stats["revenue_series"]) == 6
    assert stats["recent_activity"][0]["label"] == "New enrollments"


def test_student_stats_include_assignment_and_completion_breakdown():
    db = FakeDB([3, 2, 9, 4])
    stats = asyncio.run(AnalyticsService(db).get_student_stats("student-1"))

    assert stats["enrolled"] == 3
    assert stats["completed"] == 2
    assert stats["certificates"] == 9
    assert stats["assignments"] == 4
    assert stats["completion_rate"] == 67


def test_notification_service_creates_notification_helpers():
    db = FakeDB()
    service = NotificationService(db)

    notif = asyncio.run(service.create("user-1", "Welcome", "Welcome aboard", "system"))
    assert notif.title == "Welcome"
    assert notif.user_id == "user-1"

    enrollment_notice = asyncio.run(service.notify_enrollment("user-1", "Python Basics"))
    assert enrollment_notice.title == "Enrollment confirmed"
    assert enrollment_notice.body == "Your enrollment for Python Basics is now active."
    assert len(db.added) == 2

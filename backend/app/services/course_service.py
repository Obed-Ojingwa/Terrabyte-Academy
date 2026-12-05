import re
from typing import Dict, List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload, selectinload
from fastapi import HTTPException
from app.models.course import Course, Module, Lesson
from app.models.enrollment import Enrollment
from app.models.user import Role, User
from app.schemas.course import CourseCreate, CourseListResponse, CourseResponse, CourseUpdate, normalize_course_mode
from app.core.cache import TTLCache


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    return re.sub(r"[\s_-]+", "-", text)


def _course_catalog_response(course: Course) -> CourseResponse:
    response = CourseResponse.model_validate(course)
    for module in response.modules or []:
        for lesson in module.lessons:
            lesson.materials = []
    return response


class CourseService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self._cache = TTLCache(ttl_seconds=30)

    async def list_courses(
        self,
        search: Optional[str],
        category: Optional[str],
        mode: Optional[str],
        level: Optional[str],
        sort_by: Optional[str],
        page: int,
        page_size: int
    ) -> CourseListResponse:
        cache_key = f"courses:{search}:{category}:{mode}:{level}:{sort_by}:{page}:{page_size}"
        cached = self._cache.get(cache_key)
        if cached is not None:
            return cached

        base_query = (
            select(Course)
            .options(joinedload(Course.tutor), joinedload(Course.modules).joinedload(Module.lessons).joinedload(Lesson.materials))
            .where(Course.is_published == True)
        )
        if search:
            base_query = base_query.where(Course.title.ilike(f"%{search}%"))
        if category:
            base_query = base_query.where(Course.category == category)
        if mode:
            if mode == "physical":
                base_query = base_query.where(Course.mode.in_(("physical", "offline")))
            else:
                base_query = base_query.where(Course.mode == mode)
        if level:
            base_query = base_query.where(Course.level == level)

        # Apply sorting
        if sort_by == "popular":
            # Subquery to count enrollments per course
            enrollment_count_subq = (
                select(Enrollment.course_id, func.count(Enrollment.id).label("enrollment_count"))
                .group_by(Enrollment.course_id)
                .subquery()
            )
            base_query = (
                base_query.outerjoin(
                    enrollment_count_subq, Course.id == enrollment_count_subq.c.course_id
                )
                .order_by(
                    enrollment_count_subq.c.enrollment_count.desc().nullslast(),
                    Course.created_at.desc(),  # secondary sort by newest for tie-breaking
                )
            )
        elif sort_by == "title_asc":
            base_query = base_query.order_by(Course.title.asc())
        elif sort_by == "title_desc":
            base_query = base_query.order_by(Course.title.desc())
        else:
            # Default to newest first
            base_query = base_query.order_by(Course.created_at.desc())

        count_query = select(func.count()).select_from(base_query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        paged_query = base_query.offset((page - 1) * page_size).limit(page_size)
        courses = (await self.db.execute(paged_query)).unique().scalars().all()
        response = CourseListResponse(
            items=[_course_catalog_response(c) for c in courses],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=(total + page_size - 1) // page_size,
        )
        self._cache.set(cache_key, response)
        return response

    async def get_course_filters(self) -> Dict[str, List[str]]:
        # Get distinct non-null categories, levels, modes for published courses
        categories = (
            await self.db.execute(
                select(Course.category)
                .where(Course.is_published == True, Course.category.is_not(None))
                .distinct()
                .order_by(Course.category)
            )
        ).scalars().all()
        levels = (
            await self.db.execute(
                select(Course.level)
                .where(Course.is_published == True, Course.level.is_not(None))
                .distinct()
                .order_by(Course.level)
            )
        ).scalars().all()
        modes = (
            await self.db.execute(
                select(Course.mode)
                .where(Course.is_published == True, Course.mode.is_not(None))
                .distinct()
                .order_by(Course.mode)
            )
        ).scalars().all()
        return {
            "categories": [c for c in categories if c],
            "levels": [l for l in levels if l],
            "modes": sorted({normalize_course_mode(m) for m in modes if m}),
        }

    async def list_manageable_courses(self, user) -> list[CourseResponse]:
        role_name = user.role.name if getattr(user, "role", None) else None
        query = select(Course).options(
            joinedload(Course.tutor),
            joinedload(Course.modules).joinedload(Module.lessons).joinedload(Lesson.materials),
        )
        if role_name == "tutor":
            query = query.where(Course.tutor_id == user.id)
        elif role_name not in {"super_admin", "admin"}:
            raise HTTPException(status_code=403, detail="Not authorized")
        result = await self.db.execute(query.order_by(Course.created_at.desc()))
        courses = result.unique().scalars().all()
        return [CourseResponse.model_validate(course) for course in courses]

    async def list_popular_courses(self, limit: int = 6) -> list[CourseResponse]:
        enrollment_count_subq = (
            select(Enrollment.course_id, func.count(Enrollment.id).label("enrollment_count"))
            .group_by(Enrollment.course_id)
            .subquery()
        )
        popular_query = (
            select(Course)
            .outerjoin(enrollment_count_subq, Course.id == enrollment_count_subq.c.course_id)
            .options(
                joinedload(Course.tutor),
                selectinload(Course.modules)
                .selectinload(Module.lessons)
                .selectinload(Lesson.materials),
            )
            .where(Course.is_published == True)
            .order_by(
                func.coalesce(enrollment_count_subq.c.enrollment_count, 0).desc(),
                Course.created_at.desc(),
            )
            .limit(limit)
        )
        result = await self.db.execute(popular_query)
        courses = result.scalars().all()
        if not courses:
            fallback_query = (
                select(Course)
                .options(
                    joinedload(Course.tutor),
                    selectinload(Course.modules)
                    .selectinload(Module.lessons)
                    .selectinload(Lesson.materials),
                )
                .where(Course.is_published == True)
                .order_by(Course.created_at.desc())
                .limit(limit)
            )
            result = await self.db.execute(fallback_query)
            courses = result.scalars().all()
        return [CourseResponse.model_validate(course) for course in courses]

    async def get_course(self, course_id: UUID) -> CourseResponse:
        result = await self.db.execute(
            select(Course)
            .options(joinedload(Course.tutor), joinedload(Course.modules).joinedload(Module.lessons).joinedload(Lesson.materials))
            .where(Course.id == course_id, Course.is_published.is_(True))
        )
        course = result.unique().scalar_one_or_none()
        if not course:
            raise HTTPException(status_code=404, detail="Course not found")
        return _course_catalog_response(course)

    async def create_course(self, payload: CourseCreate, user) -> CourseResponse:
        if payload.start_date and payload.end_date and payload.end_date < payload.start_date:
            raise HTTPException(status_code=422, detail="End date must be on or after the start date")
        if payload.tutor_id:
            tutor = (
                await self.db.execute(
                    select(User)
                    .join(User.role)
                    .where(User.id == payload.tutor_id, Role.name == "tutor")
                )
            ).scalar_one_or_none()
            if not tutor:
                raise HTTPException(status_code=404, detail="Tutor not found")
        slug = slugify(payload.title)
        count = (await self.db.execute(select(func.count()).where(Course.slug.like(f"{slug}%")))).scalar()
        if count:
            slug = f"{slug}-{count}"
        course = Course(**payload.model_dump(exclude={"tutor_id"}), slug=slug, created_by=user.id, tutor_id=payload.tutor_id)
        self.db.add(course)
        await self.db.commit()
        result = await self.db.execute(
            select(Course)
            .options(
                joinedload(Course.tutor),
                joinedload(Course.modules).joinedload(Module.lessons).joinedload(Lesson.materials),
            )
            .where(Course.id == course.id)
        )
        course = result.unique().scalar_one()
        return CourseResponse.model_validate(course)

    async def update_course(self, course_id: str, payload: CourseUpdate, user) -> CourseResponse:
        result = await self.db.execute(select(Course).options(joinedload(Course.tutor)).where(Course.id == course_id))
        course = result.scalar_one_or_none()
        if not course:
            raise HTTPException(status_code=404, detail="Course not found")
        if user.role.name not in {"super_admin", "admin"}:
            if user.role.name != "tutor" or course.tutor_id != user.id:
                raise HTTPException(status_code=403, detail="Not authorized")
        updates = payload.model_dump(exclude_unset=True)
        if user.role.name == "tutor":
            admin_only_fields = {"price", "mode", "category", "level", "is_published", "thumbnail_url", "tutor_id"}
            if admin_only_fields.intersection(updates):
                raise HTTPException(
                    status_code=403,
                    detail="Only admins can change course pricing, publication, thumbnails, or tutor assignment",
                )
        for field, value in updates.items():
            setattr(course, field, value)
        start_date = payload.start_date if "start_date" in payload.model_fields_set else course.start_date
        end_date = payload.end_date if "end_date" in payload.model_fields_set else course.end_date
        if start_date and end_date and end_date < start_date:
            raise HTTPException(status_code=422, detail="End date must be on or after the start date")
        await self.db.commit()
        result = await self.db.execute(
            select(Course)
            .options(
                joinedload(Course.tutor),
                joinedload(Course.modules).joinedload(Module.lessons).joinedload(Lesson.materials),
            )
            .where(Course.id == course.id)
        )
        course = result.unique().scalar_one()
        return CourseResponse.model_validate(course)

    async def delete_course(self, course_id: str, user):
        result = await self.db.execute(select(Course).where(Course.id == course_id))
        course = result.scalar_one_or_none()
        if not course:
            raise HTTPException(status_code=404, detail="Course not found")
        await self.db.delete(course)
        await self.db.commit()
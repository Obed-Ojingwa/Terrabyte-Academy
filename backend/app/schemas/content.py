from datetime import datetime, timezone
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator


def _normalize_event_datetime(value: datetime | None) -> datetime | None:
    if value is None or value.tzinfo is None:
        return value
    return value.astimezone(timezone.utc).replace(tzinfo=None)


class BlogPostResponse(BaseModel):
    id: UUID
    title: str
    slug: str
    excerpt: Optional[str] = None
    content: Optional[str] = None
    cover_url: Optional[str] = None
    content_images: list[str] = Field(default_factory=list, max_length=4)
    category: Optional[str] = None
    is_published: bool
    published_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BlogPostCreate(BaseModel):
    title: str
    slug: str
    content: Optional[str] = None
    excerpt: Optional[str] = None
    cover_url: Optional[str] = None
    content_images: list[str] = Field(default_factory=list, max_length=4)
    category: Optional[str] = None
    is_published: bool = False


class BlogPostUpdate(BaseModel):
    title: Optional[str] = None
    slug: Optional[str] = None
    content: Optional[str] = None
    excerpt: Optional[str] = None
    cover_url: Optional[str] = None
    content_images: list[str] = Field(default_factory=list, max_length=4)
    category: Optional[str] = None
    is_published: Optional[bool] = None


class EventResponse(BaseModel):
    id: UUID
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    type: Optional[str] = None
    course_id: Optional[UUID] = None
    start_date: datetime
    end_date: Optional[datetime] = None
    location: Optional[str] = None
    link: Optional[str] = None
    is_online: bool
    created_by: Optional[UUID] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("start_date", "end_date")
    def serialize_event_datetime(self, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class EventCreate(BaseModel):
    title: str
    course_id: Optional[UUID] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    type: Optional[str] = None
    start_date: datetime
    end_date: Optional[datetime] = None
    location: Optional[str] = None
    link: Optional[str] = None
    is_online: bool = True

    @field_validator("start_date", "end_date")
    @classmethod
    def normalize_event_datetimes(cls, value: datetime | None) -> datetime | None:
        return _normalize_event_datetime(value)


class EventUpdate(BaseModel):
    title: Optional[str] = None
    course_id: Optional[UUID] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    type: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    location: Optional[str] = None
    link: Optional[str] = None
    is_online: Optional[bool] = None

    @field_validator("start_date", "end_date")
    @classmethod
    def normalize_event_datetimes(cls, value: datetime | None) -> datetime | None:
        return _normalize_event_datetime(value)


class TeamMemberResponse(BaseModel):
    id: UUID
    name: str
    role: str
    department: str
    details: str
    image_url: Optional[str] = None
    position: int
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class TeamMemberCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    role: str = Field(min_length=1, max_length=150)
    department: str = Field(min_length=1, max_length=100)
    details: str = Field(default="", max_length=5000)
    position: int = Field(default=0, ge=0, le=10000)
    is_active: bool = True

    @field_validator("name", "role", "department")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("details")
    @classmethod
    def strip_details(cls, value: str) -> str:
        return value.strip()


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    role: Optional[str] = Field(default=None, min_length=1, max_length=150)
    department: Optional[str] = Field(default=None, min_length=1, max_length=100)
    details: Optional[str] = Field(default=None, max_length=5000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    position: Optional[int] = Field(default=None, ge=0, le=10000)
    is_active: Optional[bool] = None

    @field_validator("name", "role", "department")
    @classmethod
    def strip_required_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("details")
    @classmethod
    def strip_details(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserRoleSummary(BaseModel):
    name: str


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    first_name: str
    last_name: str
    phone: Optional[str] = None
    location: Optional[str] = None
    country: Optional[str] = None
    avatar_url: Optional[str] = None
    role: UserRoleSummary
    is_active: bool = True
    is_verified: bool = False
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    phone: str | None = Field(default=None, max_length=20)
    location: str | None = Field(default=None, max_length=150)
    country: str | None = Field(default=None, max_length=100)

    @field_validator("phone", "location", "country", mode="before")
    @classmethod
    def strip_optional_profile_text(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip() or None
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserCreateRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    location: Optional[str] = Field(default=None, max_length=150)
    country: Optional[str] = Field(default=None, max_length=100)
    role_name: Optional[str] = Field(default="student", min_length=1, max_length=50)

    @field_validator("phone", "location", "country", mode="before")
    @classmethod
    def strip_optional_profile_text(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip() or None
        return value


class UserUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    certificate_name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=20)
    location: Optional[str] = Field(default=None, max_length=150)
    country: Optional[str] = Field(default=None, max_length=100)
    avatar_url: Optional[str] = None
    is_active: Optional[bool] = None
    role_name: Optional[str] = Field(default=None, min_length=1, max_length=50)

    @field_validator("certificate_name")
    @classmethod
    def validate_certificate_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Certificate name cannot be blank")
        return value

    @field_validator("phone", "location", "country", mode="before")
    @classmethod
    def strip_optional_profile_text(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip() or None
        return value


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse


class RefreshRequest(BaseModel):
    refresh_token: str


class GoogleOAuthRequest(BaseModel):
    access_token: str = Field(min_length=20, max_length=8192)


class RefreshTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from app.database import get_db
from app.api.deps import get_current_user, require_admin
from app.models.user import Role, User
from app.schemas.auth import UserCreateRequest, UserUpdateRequest
from app.core.security import hash_password
from app.services.image_service import AVATAR_MAX_DIMENSION, optimize_image
from app.services.storage_service import StorageService

router = APIRouter(prefix="/users", tags=["Users"])
MAX_AVATAR_SIZE = 5 * 1024 * 1024
AVATAR_FORMATS = {
    "image/jpeg": (".jpg", lambda content: content.startswith(b"\xff\xd8\xff")),
    "image/png": (".png", lambda content: content.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": (
        ".webp",
        lambda content: len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP",
    ),
}

@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "certificate_name": current_user.certificate_name,
        "phone": current_user.phone,
        "location": current_user.location,
        "country": current_user.country,
        "avatar_url": current_user.avatar_url,
        "role": {"name": current_user.role.name},
        "is_verified": current_user.is_verified,
        "created_at": current_user.created_at,
    }

@router.patch("/me")
async def update_me(payload: UserUpdateRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if payload.first_name is not None:
        current_user.first_name = payload.first_name
    if payload.last_name is not None:
        current_user.last_name = payload.last_name
    if payload.certificate_name is not None:
        current_user.certificate_name = payload.certificate_name
    if "phone" in payload.model_fields_set:
        current_user.phone = payload.phone
    if "location" in payload.model_fields_set:
        current_user.location = payload.location
    if "country" in payload.model_fields_set:
        current_user.country = payload.country
    if payload.avatar_url is not None:
        current_user.avatar_url = payload.avatar_url
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user, ["role"])
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "certificate_name": current_user.certificate_name,
        "phone": current_user.phone,
        "location": current_user.location,
        "country": current_user.country,
        "avatar_url": current_user.avatar_url,
        "role": {"name": current_user.role.name},
        "is_verified": current_user.is_verified,
        "created_at": current_user.created_at,
    }


@router.post("/me/avatar")
async def upload_my_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role.name != "student":
        raise HTTPException(status_code=403, detail="Only students can upload a profile photo")

    content_type = (file.content_type or "").lower()
    avatar_format = AVATAR_FORMATS.get(content_type)
    if avatar_format is None:
        raise HTTPException(status_code=415, detail="Profile photos must be JPEG, PNG, or WebP images")

    contents = await file.read(MAX_AVATAR_SIZE + 1)
    if len(contents) > MAX_AVATAR_SIZE:
        raise HTTPException(status_code=413, detail="Profile photos must be 5 MB or smaller")
    if not contents or not avatar_format[1](contents):
        raise HTTPException(status_code=415, detail="The uploaded file does not match its image type")

    contents, content_type, extension = await run_in_threadpool(
        optimize_image, contents, content_type, avatar_format[0], AVATAR_MAX_DIMENSION
    )
    key = f"avatars/{current_user.id}/{uuid.uuid4().hex}{extension}"
    storage = StorageService()
    try:
        await run_in_threadpool(storage.upload_file, key, contents, content_type)
        avatar_url = storage.get_public_url(key)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Unable to upload profile photo") from exc

    current_user.avatar_url = avatar_url
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)
    return {"id": str(current_user.id), "avatar_url": current_user.avatar_url}


@router.post("/", status_code=201)
async def create_user(payload: UserCreateRequest, current_user=Depends(require_admin), db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == payload.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already registered")

    if payload.role_name in {"admin", "super_admin"} and current_user.role.name != "super_admin":
        raise HTTPException(status_code=403, detail="Only super admin can create admin accounts")

    role_result = await db.execute(select(Role).where(Role.name == payload.role_name))
    role = role_result.scalar_one_or_none()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        first_name=payload.first_name,
        last_name=payload.last_name,
        phone=payload.phone,
        location=payload.location,
        country=payload.country,
        role_id=role.id,
        is_active=True,
        is_verified=False,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    await db.refresh(user, ["role"])
    return {
        "id": str(user.id),
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "phone": user.phone,
        "location": user.location,
        "country": user.country,
        "avatar_url": user.avatar_url,
        "role": {"name": user.role.name},
        "is_active": user.is_active,
        "is_verified": user.is_verified,
        "created_at": user.created_at,
    }


@router.get("/")
async def list_users(current_user=Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).options(joinedload(User.role)))
    users = result.scalars().all()
    return {
        "items": [
            {
                "id": str(u.id),
                "email": u.email,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "phone": u.phone,
                "location": u.location,
                "country": u.country,
                "is_active": u.is_active,
                "is_verified": u.is_verified,
                "created_at": u.created_at,
                "role": {"name": u.role.name} if u.role else None,
            }
            for u in users
        ]
    }


@router.patch("/{user_id}")
async def update_user(user_id: str, payload: UserUpdateRequest, current_user=Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).options(joinedload(User.role)).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    elevated_roles = {"admin", "super_admin"}
    if current_user.role.name != "super_admin" and (
        payload.role_name in elevated_roles
        or (
            user.role.name in elevated_roles
            and (payload.role_name is not None or payload.is_active is not None)
        )
    ):
        raise HTTPException(status_code=403, detail="Only super admin can manage admin accounts")

    if payload.first_name is not None:
        user.first_name = payload.first_name
    if payload.last_name is not None:
        user.last_name = payload.last_name
    if "phone" in payload.model_fields_set:
        user.phone = payload.phone
    if "location" in payload.model_fields_set:
        user.location = payload.location
    if "country" in payload.model_fields_set:
        user.country = payload.country
    if payload.avatar_url is not None:
        user.avatar_url = payload.avatar_url
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.role_name is not None:
        role_result = await db.execute(select(Role).where(Role.name == payload.role_name))
        role = role_result.scalar_one_or_none()
        if not role:
            raise HTTPException(status_code=404, detail="Role not found")
        user.role_id = role.id

    db.add(user)
    await db.commit()
    await db.refresh(user, ["role"])
    return {
        "id": str(user.id),
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "phone": user.phone,
        "location": user.location,
        "country": user.country,
        "avatar_url": user.avatar_url,
        "role": {"name": user.role.name},
        "is_active": user.is_active,
        "is_verified": user.is_verified,
        "created_at": user.created_at,
    }

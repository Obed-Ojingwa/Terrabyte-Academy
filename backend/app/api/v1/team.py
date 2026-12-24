from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_admin
from app.database import get_db
from app.models.team_member import TeamMember
from app.schemas.content import TeamMemberCreate, TeamMemberResponse, TeamMemberUpdate
from app.services.image_service import PORTRAIT_MAX_DIMENSION, optimize_image
from app.services.storage_service import StorageService

router = APIRouter(prefix="/team", tags=["Team"])
MAX_TEAM_PHOTO_SIZE = 5 * 1024 * 1024
TEAM_PHOTO_FORMATS = {
    "image/jpeg": (".jpg", lambda content: content.startswith(b"\xff\xd8\xff")),
    "image/png": (".png", lambda content: content.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": (
        ".webp",
        lambda content: len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP",
    ),
}


@router.get("/", response_model=list[TeamMemberResponse])
async def list_public_team_members(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(TeamMember)
        .where(TeamMember.is_active.is_(True))
        .order_by(TeamMember.position, TeamMember.name)
    )
    return result.scalars().all()


@router.get("/manage", response_model=list[TeamMemberResponse])
async def list_team_members_for_management(
    current_user=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(TeamMember).order_by(TeamMember.position, TeamMember.name)
    )
    return result.scalars().all()


@router.post("/", response_model=TeamMemberResponse, status_code=201)
async def create_team_member(
    payload: TeamMemberCreate,
    current_user=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    member = TeamMember(**payload.model_dump())
    db.add(member)
    await db.commit()
    await db.refresh(member)
    return member


@router.put("/{member_id}", response_model=TeamMemberResponse)
async def update_team_member(
    member_id: UUID,
    payload: TeamMemberUpdate,
    current_user=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    member = await db.get(TeamMember, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(member, field, value)
    await db.commit()
    await db.refresh(member)
    return member


@router.post("/{member_id}/photo", response_model=TeamMemberResponse)
async def upload_team_member_photo(
    member_id: UUID,
    file: UploadFile = File(...),
    current_user=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    member = await db.get(TeamMember, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")

    content_type = (file.content_type or "").lower()
    image_format = TEAM_PHOTO_FORMATS.get(content_type)
    if image_format is None:
        raise HTTPException(status_code=415, detail="Profile photos must be JPEG, PNG, or WebP images")

    contents = await file.read(MAX_TEAM_PHOTO_SIZE + 1)
    if len(contents) > MAX_TEAM_PHOTO_SIZE:
        raise HTTPException(status_code=413, detail="Profile photos must be 5 MB or smaller")
    if not contents or not image_format[1](contents):
        raise HTTPException(status_code=415, detail="The uploaded file does not match its image type")

    contents, content_type, extension = await run_in_threadpool(
        optimize_image, contents, content_type, image_format[0], PORTRAIT_MAX_DIMENSION
    )
    key = f"team-profiles/{member.id}/{uuid4().hex}{extension}"
    try:
        storage = StorageService()
        await run_in_threadpool(storage.upload_file, key, contents, content_type)
        member.image_url = storage.get_public_url(key)
        await db.commit()
        await db.refresh(member)
    except HTTPException:
        raise
    except Exception as exc:
        await db.rollback()
        raise HTTPException(status_code=500, detail="Unable to upload team member photo") from exc
    return member


@router.delete("/{member_id}", status_code=204)
async def delete_team_member(
    member_id: UUID,
    current_user=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    member = await db.get(TeamMember, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    await db.delete(member)
    await db.commit()

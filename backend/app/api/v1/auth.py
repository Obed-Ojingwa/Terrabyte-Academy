import logging

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.config import settings
from app.schemas.auth import GoogleOAuthRequest, LoginRequest, RegisterRequest, TokenResponse, RefreshRequest
from app.services.auth_service import AuthService
from app.services.email_service import send_registration_confirmation_email
from app.api.deps import security

router = APIRouter(prefix="/auth", tags=["Authentication"])
logger = logging.getLogger(__name__)


async def verify_supabase_google_access_token(
    access_token: str,
    *,
    client: httpx.AsyncClient | None = None,
) -> dict[str, str | None]:
    if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured on the backend")

    supabase_url = settings.SUPABASE_URL.rstrip("/")
    if not supabase_url.startswith(("https://", "http://localhost", "http://127.0.0.1")):
        raise HTTPException(status_code=503, detail="Supabase URL must use HTTPS")

    try:
        if client is None:
            async with httpx.AsyncClient(timeout=10) as supabase_client:
                response = await supabase_client.get(
                    f"{supabase_url}/auth/v1/user",
                    headers={
                        "apikey": settings.SUPABASE_ANON_KEY,
                        "Authorization": f"Bearer {access_token}",
                    },
                )
        else:
            response = await client.get(
                f"{supabase_url}/auth/v1/user",
                headers={
                    "apikey": settings.SUPABASE_ANON_KEY,
                    "Authorization": f"Bearer {access_token}",
                },
            )
    except httpx.TimeoutException as exc:
        logger.warning("Supabase token verification timed out")
        raise HTTPException(status_code=503, detail="Google sign-in verification timed out") from exc
    except httpx.RequestError as exc:
        logger.exception("Unable to reach Supabase Auth")
        raise HTTPException(status_code=503, detail="Google sign-in verification is unavailable") from exc

    if response.status_code in {401, 403}:
        raise HTTPException(status_code=401, detail="Google sign-in session is invalid or expired")
    if response.status_code != 200:
        logger.error("Supabase Auth user verification returned status %s", response.status_code)
        raise HTTPException(status_code=503, detail="Google sign-in verification failed")

    try:
        identity = response.json()
    except ValueError as exc:
        logger.error("Supabase Auth returned an invalid user response")
        raise HTTPException(status_code=502, detail="Google sign-in verification returned an invalid response") from exc

    if not isinstance(identity, dict):
        raise HTTPException(status_code=502, detail="Google sign-in verification returned an invalid response")

    app_metadata = identity.get("app_metadata") or {}
    user_metadata = identity.get("user_metadata") or {}
    identities = identity.get("identities") or []
    if not isinstance(app_metadata, dict) or not isinstance(user_metadata, dict):
        raise HTTPException(status_code=502, detail="Supabase Auth returned an invalid user response")
    if not isinstance(identities, list):
        raise HTTPException(status_code=502, detail="Supabase Auth returned an invalid user response")
    providers = app_metadata.get("providers") or []
    if not isinstance(providers, list):
        raise HTTPException(status_code=502, detail="Supabase Auth returned an invalid user response")
    is_google_identity = (
        app_metadata.get("provider") == "google"
        or "google" in providers
        or any(item.get("provider") == "google" for item in identities if isinstance(item, dict))
    )
    if not is_google_identity:
        raise HTTPException(status_code=403, detail="This endpoint only accepts Google sign-in")

    email = identity.get("email")
    is_email_verified = bool(
        identity.get("email_confirmed_at")
        or identity.get("confirmed_at")
        or user_metadata.get("email_verified") is True
    )
    if not isinstance(email, str) or "@" not in email or not is_email_verified:
        raise HTTPException(status_code=401, detail="A verified Google email address is required")

    full_name = user_metadata.get("full_name") or user_metadata.get("name") or ""
    name_parts = str(full_name).strip().split()
    first_name = str(user_metadata.get("given_name") or user_metadata.get("first_name") or (name_parts[0] if name_parts else email.split("@", 1)[0])).strip()
    last_name = str(user_metadata.get("family_name") or user_metadata.get("last_name") or " ".join(name_parts[1:]) or "Student").strip()
    avatar_url = user_metadata.get("avatar_url") or user_metadata.get("picture")
    if not isinstance(avatar_url, str) or not avatar_url.startswith("https://") or len(avatar_url) > 500:
        avatar_url = None

    return {
        "email": email,
        "first_name": first_name[:100] or "Student",
        "last_name": last_name[:100] or "Student",
        "avatar_url": avatar_url,
    }


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(
    payload: RegisterRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    session = await AuthService(db).register(payload)
    background_tasks.add_task(
        send_registration_confirmation_email,
        session.user.email,
        session.user.first_name,
    )
    return session


@router.post("/google", response_model=TokenResponse)
async def google_login(
    payload: GoogleOAuthRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    identity = await verify_supabase_google_access_token(payload.access_token)
    session, created = await AuthService(db).login_with_google_identity(**identity)
    if created:
        background_tasks.add_task(
            send_registration_confirmation_email,
            session.user.email,
            session.user.first_name,
        )
    return session


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    return await AuthService(db).login(payload)

@router.post("/refresh")
async def refresh_token(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    try:
        return await AuthService(db).refresh(payload.refresh_token)
    except HTTPException as exc:
        if exc.status_code == status.HTTP_401_UNAUTHORIZED:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token") from exc
        raise

@router.post("/logout")
async def logout(credentials: HTTPAuthorizationCredentials = Depends(security), db: AsyncSession = Depends(get_db)):
    return await AuthService(db).logout(credentials.credentials)

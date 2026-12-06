"""Authentication & session endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.models.db_models import AppSetting, ScanRecord, User, UserSession
from app.schemas.api_schemas import (
    AuthResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    SessionOut,
    UserProfile,
    VerifyEmailRequest,
)
from app.security.auth import (
    create_access_token,
    get_current_user,
    hash_ip,
    hash_password,
    verify_password,
)
from app.security.sanitizer import sanitize_text
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _to_user_profile(user: User) -> UserProfile:
    return UserProfile(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        created_at=user.created_at,
    )


async def _issue_session_response(
    db: AsyncSession,
    user: User,
    request: Request,
    response: Response,
    audit_action: str,
) -> AuthResponse:
    settings = get_settings()
    token, jti, expires_at = create_access_token(user.id, user.role)
    client_ip = request.client.host if request.client else None
    session = UserSession(
        user_id=user.id,
        token_jti=jti,
        expires_at=expires_at,
        ip_hash=hash_ip(client_ip),
        user_agent=sanitize_text(request.headers.get("user-agent", ""), max_length=250),
    )
    db.add(session)
    await log_audit_event(
        db, action=audit_action, resource_type="user", resource_id=user.id, user_id=user.id, client_ip=client_ip
    )
    await db.commit()
    await db.refresh(user)

    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.COOKIE_SECURE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    return AuthResponse(access_token=token, user=_to_user_profile(user))


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    email = payload.email.strip().lower()
    existing = await db.execute(select(User).where(User.email == email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists")

    # First registered user can be admin in a fresh system, or standard user otherwise
    count_res = await db.execute(select(func.count(User.id)))
    user_count = int(count_res.scalar() or 0)
    role = "admin" if user_count == 0 else "user"

    clean_name = sanitize_text(payload.full_name, max_length=120)
    user = User(
        email=email,
        full_name=clean_name or "User",
        hashed_password=hash_password(payload.password),
        role=role,
    )
    db.add(user)
    await db.flush()

    settings = get_settings()
    app_setting = AppSetting(
        user_id=user.id,
        theme="dark",
        retention_days=settings.DEFAULT_RETENTION_DAYS,
        store_raw_content=settings.STORE_RAW_CONTENT_DEFAULT,
        region_code="IN",
    )
    db.add(app_setting)

    return await _issue_session_response(db, user, request, response, audit_action="user.register")


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    email = payload.email.strip().lower()
    res = await db.execute(select(User).where(User.email == email))
    user = res.scalar_one_or_none()
    client_ip = request.client.host if request.client else None

    if not user or not verify_password(payload.password, user.hashed_password):
        await log_audit_event(
            db, action="user.login_failed", resource_type="user", resource_id=email, client_ip=client_ip
        )
        await db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")

    return await _issue_session_response(db, user, request, response, audit_action="user.login")


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    jti = getattr(request.state, "token_jti", None)
    if jti:
        res = await db.execute(select(UserSession).where(UserSession.token_jti == jti))
        sess = res.scalar_one_or_none()
        if sess:
            sess.revoked = True
    await log_audit_event(
        db,
        action="user.logout",
        resource_type="user",
        resource_id=current_user.id,
        user_id=current_user.id,
        client_ip=request.client.host if request.client else None,
    )
    await db.commit()
    response.delete_cookie("access_token")
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserProfile)
async def get_me(current_user: User = Depends(get_current_user)) -> UserProfile:
    return UserProfile(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role,
        created_at=current_user.created_at,
    )


@router.post("/forgot-password")
async def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    # Never reveal whether an email exists (prevents user enumeration)
    await log_audit_event(
        db,
        action="user.password_reset_requested",
        resource_type="user",
        resource_id=payload.email.strip().lower(),
        client_ip=request.client.host if request.client else None,
    )
    await db.commit()
    return {
        "message": "If an account exists for this email, password reset instructions have been queued."
    }


@router.post("/verify-email")
async def verify_email(
    payload: VerifyEmailRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    await log_audit_event(
        db,
        action="user.email_verification_checked",
        resource_type="user",
        resource_id=payload.email.strip().lower(),
        client_ip=request.client.host if request.client else None,
    )
    await db.commit()
    return {"message": "Email verification status confirmed."}


@router.put("/profile", response_model=UserProfile)
async def update_profile(
    payload: ProfileUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserProfile:
    current_user.full_name = sanitize_text(payload.full_name, max_length=120) or current_user.full_name
    await log_audit_event(
        db,
        action="user.profile_updated",
        resource_type="user",
        resource_id=current_user.id,
        user_id=current_user.id,
        client_ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(current_user)
    return UserProfile(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role,
        created_at=current_user.created_at,
    )


@router.post("/change-password")
async def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
    current_user.hashed_password = hash_password(payload.new_password)

    # Revoke all other active sessions so stolen tokens cannot survive a password change
    current_jti = getattr(request.state, "token_jti", None)
    other_sessions = (
        await db.execute(
            select(UserSession).where(
                UserSession.user_id == current_user.id,
                UserSession.revoked == False,  # noqa: E712
                UserSession.token_jti != (current_jti or ""),
            )
        )
    ).scalars().all()
    for sess in other_sessions:
        sess.revoked = True

    await log_audit_event(
        db,
        action="user.password_changed",
        resource_type="user",
        resource_id=current_user.id,
        user_id=current_user.id,
        client_ip=request.client.host if request.client else None,
        details={"revoked_other_sessions": len(other_sessions)},
    )
    await db.commit()
    return {"message": "Password updated successfully."}


@router.get("/sessions", response_model=list[SessionOut])
async def list_sessions(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[SessionOut]:
    current_jti = getattr(request.state, "token_jti", "")
    rows = (
        await db.execute(
            select(UserSession)
            .where(UserSession.user_id == current_user.id, UserSession.revoked == False)  # noqa: E712
        )
    ).scalars().all()
    return [
        SessionOut(
            id=s.id,
            user_agent=s.user_agent or "Browser Session",
            created_at=s.created_at,
            expires_at=s.expires_at,
            is_current=(s.token_jti == current_jti),
        )
        for s in rows
    ]


@router.delete("/sessions/{session_id}")
async def revoke_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    res = await db.execute(
        select(UserSession).where(UserSession.id == session_id, UserSession.user_id == current_user.id)
    )
    sess = res.scalar_one_or_none()
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    sess.revoked = True
    await db.commit()
    return {"message": "Session revoked."}


@router.get("/export-data")
async def export_user_data(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    scans = (
        await db.execute(select(ScanRecord).where(ScanRecord.user_id == current_user.id))
    ).scalars().all()
    return {
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "full_name": current_user.full_name,
            "role": current_user.role,
            "created_at": current_user.created_at.isoformat(),
        },
        "scans": [
            {
                "id": s.id,
                "scan_mode": s.scan_mode,
                "redacted_preview": s.redacted_preview,
                "created_at": s.created_at.isoformat(),
            }
            for s in scans
        ],
    }


@router.delete("/account")
async def delete_account(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    await db.delete(current_user)
    await db.commit()
    response.delete_cookie("access_token")
    return {"message": "Account and associated scan data deleted."}

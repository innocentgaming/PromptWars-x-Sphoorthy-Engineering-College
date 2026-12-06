"""Dashboard statistics, threat-intel status, reports, settings, and admin endpoints."""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, UTC
import json
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.models.db_models import (
    AppSetting,
    AuditEvent,
    ScanRecord,
    ScanResult,
    ThreatIntelRecord,
    User,
    UserReport,
)
from app.schemas.api_schemas import (
    AdminOverviewResponse,
    AdminUserUpdateRequest,
    ContactRequest,
    DashboardStatsResponse,
    ReportCreateRequest,
    ReportOut,
    ScanHistoryItem,
    SettingsOut,
    SettingsUpdateRequest,
)
from app.security.auth import get_current_user, require_admin
from app.security.sanitizer import sanitize_text
from app.services.audit_service import log_audit_event

router = APIRouter(tags=["Dashboard, Settings & Admin"])


def _provider_health_map() -> dict[str, str]:
    settings = get_settings()
    return {
        "rule_engine": "online",
        "url_analyzer": "online",
        "ml_classifier": "online",
        "virustotal": "configured" if settings.VIRUSTOTAL_API_KEY else "unconfigured",
        "google_safe_browsing": "configured" if settings.GOOGLE_SAFE_BROWSING_API_KEY else "unconfigured",
        "llm_reasoning": (
            f"configured ({settings.LLM_PROVIDER}:{settings.LLM_MODEL})"
            if settings.LLM_PROVIDER.lower() in ("openai", "gemini") and settings.LLM_API_KEY
            else "deterministic_fallback"
        ),
    }


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DashboardStatsResponse:
    # 1. SQL-level aggregation for risk distribution
    risk_rows = (
        await db.execute(
            select(ScanResult.risk_level, func.count(ScanResult.id))
            .join(ScanRecord, ScanRecord.id == ScanResult.scan_id)
            .where(ScanRecord.user_id == current_user.id)
            .group_by(ScanResult.risk_level)
        )
    ).all()

    risk_dist = {"Low": 0, "Moderate": 0, "High": 0, "Critical": 0}
    for level, cnt in risk_rows:
        risk_dist[level] = int(cnt)

    total_scans = sum(risk_dist.values())
    threats_detected = risk_dist["Moderate"] + risk_dist["High"] + risk_dist["Critical"]
    critical_alerts = risk_dist["Critical"]

    # 2. SQL-level aggregation for category distribution
    cat_rows = (
        await db.execute(
            select(ScanResult.scam_category, func.count(ScanResult.id))
            .join(ScanRecord, ScanRecord.id == ScanResult.scan_id)
            .where(ScanRecord.user_id == current_user.id)
            .group_by(ScanResult.scam_category)
        )
    ).all()
    cat_dist = {cat: int(cnt) for cat, cnt in cat_rows}

    # 3. Bounded 14-day window for daily trends
    cutoff = datetime.now(UTC) - timedelta(days=14)
    trend_rows = (
        await db.execute(
            select(ScanRecord.created_at, ScanResult.risk_level)
            .join(ScanResult, ScanResult.scan_id == ScanRecord.id)
            .where(ScanRecord.user_id == current_user.id, ScanRecord.created_at >= cutoff)
        )
    ).all()
    daily_map: dict[str, dict[str, int]] = defaultdict(lambda: {"scans": 0, "threats": 0})
    for created_at, level in trend_rows:
        day_key = created_at.strftime("%Y-%m-%d")
        daily_map[day_key]["scans"] += 1
        if level in ("High", "Critical"):
            daily_map[day_key]["threats"] += 1

    # 4. Bounded LIMIT 6 query for recent scans
    recent_rows = (
        await db.execute(
            select(ScanRecord, ScanResult)
            .join(ScanResult, ScanResult.scan_id == ScanRecord.id)
            .where(ScanRecord.user_id == current_user.id)
            .order_by(desc(ScanRecord.created_at))
            .limit(6)
        )
    ).all()

    recent_scans = [
        ScanHistoryItem(
            scan_id=rec.id,
            scan_mode=rec.scan_mode,
            redacted_preview=rec.redacted_preview,
            risk_score=res.risk_score,
            risk_level=res.risk_level,
            scam_category=res.scam_category,
            confidence_level=res.confidence_level,
            created_at=rec.created_at,
        )
        for rec, res in recent_rows
    ]

    daily_trends = [
        {"date": day, "scans": vals["scans"], "threats": vals["threats"]}
        for day, vals in sorted(daily_map.items())
    ]

    return DashboardStatsResponse(
        total_scans=total_scans,
        threats_detected=threats_detected,
        critical_alerts=critical_alerts,
        low_risk_scans=risk_dist.get("Low", 0),
        risk_distribution=risk_dist,
        category_distribution=dict(cat_dist),
        recent_scans=recent_scans,
        daily_trends=daily_trends,
        provider_health=_provider_health_map(),
    )


@router.get("/threat-intel/status")
async def get_threat_intel_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    # Return provider configuration status + user's own recent threat-intel lookups
    rows = (
        await db.execute(
            select(ThreatIntelRecord, ScanRecord)
            .join(ScanResult, ScanResult.id == ThreatIntelRecord.result_id)
            .join(ScanRecord, ScanRecord.id == ScanResult.scan_id)
            .where(ScanRecord.user_id == current_user.id)
            .order_by(desc(ThreatIntelRecord.checked_at))
            .limit(20)
        )
    ).all()

    return {
        "providers": _provider_health_map(),
        "recent_lookups": [
            {
                "id": ti.id,
                "scan_id": rec.id,
                "provider": ti.provider,
                "status": ti.status,
                "verdict": ti.verdict,
                "details": ti.raw_summary_json,
                "checked_at": ti.checked_at.isoformat(),
            }
            for ti, rec in rows
        ],
    }


@router.post("/reports", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
async def create_report(
    payload: ReportCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReportOut:
    if payload.scan_id:
        scan_check = await db.execute(
            select(ScanRecord).where(ScanRecord.id == payload.scan_id, ScanRecord.user_id == current_user.id)
        )
        if not scan_check.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referenced scan not found")

    report = UserReport(
        user_id=current_user.id,
        scan_id=payload.scan_id,
        report_type=payload.report_type,
        notes=sanitize_text(payload.notes, max_length=2000),
    )
    db.add(report)
    await db.flush()
    await log_audit_event(
        db,
        action="report.created",
        resource_type="report",
        resource_id=report.id,
        user_id=current_user.id,
        client_ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(report)
    return ReportOut(
        id=report.id,
        scan_id=report.scan_id,
        report_type=report.report_type,
        notes=report.notes,
        status=report.status,
        created_at=report.created_at,
    )


@router.get("/reports", response_model=list[ReportOut])
async def list_reports(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ReportOut]:
    rows = (
        await db.execute(
            select(UserReport)
            .where(UserReport.user_id == current_user.id)
            .order_by(desc(UserReport.created_at))
            .limit(50)
        )
    ).scalars().all()
    return [
        ReportOut(
            id=r.id,
            scan_id=r.scan_id,
            report_type=r.report_type,
            notes=r.notes,
            status=r.status,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.get("/settings", response_model=SettingsOut)
async def get_user_settings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SettingsOut:
    res = await db.execute(select(AppSetting).where(AppSetting.user_id == current_user.id))
    setting = res.scalar_one_or_none()
    if not setting:
        defaults = get_settings()
        return SettingsOut(
            theme="dark",
            retention_days=defaults.DEFAULT_RETENTION_DAYS,
            store_raw_content=defaults.STORE_RAW_CONTENT_DEFAULT,
            region_code="IN",
        )
    return SettingsOut(
        theme=setting.theme,
        retention_days=setting.retention_days,
        store_raw_content=setting.store_raw_content,
        region_code=setting.region_code,
    )


@router.put("/settings", response_model=SettingsOut)
async def update_user_settings(
    payload: SettingsUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SettingsOut:
    res = await db.execute(select(AppSetting).where(AppSetting.user_id == current_user.id))
    setting = res.scalar_one_or_none()
    if not setting:
        defaults = get_settings()
        setting = AppSetting(
            user_id=current_user.id,
            theme="dark",
            retention_days=defaults.DEFAULT_RETENTION_DAYS,
            store_raw_content=defaults.STORE_RAW_CONTENT_DEFAULT,
            region_code="IN",
        )
        db.add(setting)

    if payload.theme is not None:
        setting.theme = payload.theme
    if payload.retention_days is not None:
        setting.retention_days = payload.retention_days
    if payload.store_raw_content is not None:
        setting.store_raw_content = payload.store_raw_content
    if payload.region_code is not None:
        setting.region_code = payload.region_code.upper()

    await log_audit_event(
        db,
        action="settings.updated",
        resource_type="settings",
        resource_id=current_user.id,
        user_id=current_user.id,
        client_ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(setting)
    return SettingsOut(
        theme=setting.theme,
        retention_days=setting.retention_days,
        store_raw_content=setting.store_raw_content,
        region_code=setting.region_code,
    )


@router.get("/admin/overview", response_model=AdminOverviewResponse)
async def admin_overview(
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminOverviewResponse:
    total_users = int((await db.execute(select(func.count(User.id)))).scalar() or 0)
    total_scans = int((await db.execute(select(func.count(ScanRecord.id)))).scalar() or 0)
    total_reports = int((await db.execute(select(func.count(UserReport.id)))).scalar() or 0)
    critical_scans = int(
        (await db.execute(select(func.count(ScanResult.id)).where(ScanResult.risk_level == "Critical"))).scalar() or 0
    )

    audit_rows = (
        await db.execute(select(AuditEvent).order_by(desc(AuditEvent.created_at)).limit(25))
    ).scalars().all()
    report_rows = (
        await db.execute(select(UserReport).order_by(desc(UserReport.created_at)).limit(15))
    ).scalars().all()
    user_rows = (
        await db.execute(select(User).order_by(desc(User.created_at)).limit(50))
    ).scalars().all()

    eval_path = Path(__file__).resolve().parents[3] / "ml" / "evaluation" / "evaluation_report.json"
    model_metrics: dict = {}
    if eval_path.exists():
        try:
            model_metrics = json.loads(eval_path.read_text(encoding="utf-8"))
        except ValueError:
            model_metrics = {}

    return AdminOverviewResponse(
        total_users=total_users,
        total_scans=total_scans,
        total_reports=total_reports,
        critical_scans=critical_scans,
        users=[
            {
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role,
                "is_active": u.is_active,
                "created_at": u.created_at.isoformat(),
            }
            for u in user_rows
        ],
        model_metrics=model_metrics,
        recent_audit_events=[
            {
                "id": a.id,
                "action": a.action,
                "resource_type": a.resource_type,
                "resource_id": a.resource_id,
                "created_at": a.created_at.isoformat(),
            }
            for a in audit_rows
        ],
        recent_reports=[
            {
                "id": r.id,
                "report_type": r.report_type,
                "status": r.status,
                "notes": r.notes,
                "created_at": r.created_at.isoformat(),
            }
            for r in report_rows
        ],
    )


@router.patch("/admin/users/{user_id}")
async def admin_update_user(
    user_id: str,
    payload: AdminUserUpdateRequest,
    current_admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if user_id == current_admin.id and payload.is_active is False:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot deactivate your own admin account")
    res = await db.execute(select(User).where(User.id == user_id))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.role is not None:
        user.role = payload.role
    await db.commit()
    return {"id": user.id, "is_active": user.is_active, "role": user.role}


@router.post("/contact", status_code=status.HTTP_201_CREATED)
async def submit_contact(
    payload: ContactRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    await log_audit_event(
        db,
        action="contact.submitted",
        resource_type="contact",
        resource_id=payload.email.strip().lower(),
        client_ip=request.client.host if request.client else None,
        details={"name": sanitize_text(payload.name, max_length=120)},
    )
    await db.commit()
    return {"message": "Thank you! Your inquiry has been received."}

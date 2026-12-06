"""Scam scanner and scan history endpoints with user-level isolation."""

from __future__ import annotations

import hashlib
from datetime import datetime, timedelta, UTC
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import ColumnElement, asc, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.database import get_db
from app.detection.pipeline import run_detection_pipeline
from app.models.db_models import (
    AppSetting,
    DetectionIndicator,
    ScanRecord,
    ScanResult,
    ThreatIntelRecord,
    User,
)
from app.schemas.api_schemas import (
    ExplanationOut,
    GuidanceOut,
    IndicatorOut,
    ScanAnalysisResponse,
    ScanHistoryItem,
    ScanHistoryListResponse,
    ScanRequest,
    ThreatIntelOut,
)
from app.security.auth import get_current_user
from app.security.rate_limit import enforce_scan_rate_limit
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/scans", tags=["Scanner & History"])


async def _load_scan_with_relations(db: AsyncSession, scan_id: str, user_id: str) -> ScanRecord | None:
    res = await db.execute(
        select(ScanRecord)
        .options(
            selectinload(ScanRecord.result).selectinload(ScanResult.indicators),
            selectinload(ScanRecord.result).selectinload(ScanResult.threat_intel_records),
        )
        .where(ScanRecord.id == scan_id, ScanRecord.user_id == user_id)
    )
    return res.scalar_one_or_none()


def _to_analysis_response(record: ScanRecord, result: ScanResult) -> ScanAnalysisResponse:
    summary = result.summary_json or {}
    guidance = result.guidance_json or {}
    return ScanAnalysisResponse(
        scan_id=record.id,
        scan_mode=record.scan_mode,
        redacted_preview=record.redacted_preview,
        risk_score=result.risk_score,
        risk_level=result.risk_level,
        scam_category=result.scam_category,
        confidence_level=result.confidence_level,
        score_disclaimer=summary.get(
            "score_disclaimer",
            "This 0-100 risk score is a weighted heuristic index, not a calibrated probability.",
        ),
        missing_information=result.missing_info_json or [],
        indicators=[
            IndicatorOut(
                layer=ind.layer,
                indicator_type=ind.indicator_type,
                severity=ind.severity,
                title=ind.title,
                description=ind.description,
                evidence_snippet=ind.evidence_snippet,
                weight=ind.weight,
            )
            for ind in result.indicators
        ],
        threat_intel=[
            ThreatIntelOut(
                provider=ti.provider,
                status=ti.status,
                verdict=ti.verdict,
                details=ti.raw_summary_json or {},
            )
            for ti in result.threat_intel_records
        ],
        explanation=ExplanationOut(
            what_was_detected=summary.get("what_was_detected", ""),
            why_suspicious=summary.get("why_suspicious", ""),
            specific_indicators=summary.get("specific_indicators", []),
            uncertain_information=summary.get("uncertain_information", []),
            potential_impact=summary.get("potential_impact", ""),
            recommended_actions=summary.get("recommended_actions", []),
            ai_provider_used=summary.get("ai_provider_used", "deterministic_signal_grounded"),
        ),
        guidance=GuidanceOut(
            emergency_actions=guidance.get("emergency_actions", []),
            general_awareness=guidance.get("general_awareness", []),
            reporting_channels=guidance.get("reporting_channels", []),
        ),
        analyzed_urls=result.analyzed_urls_json or [],
        prompt_injection_detected=bool(summary.get("prompt_injection_detected", False)),
        analyzed_at=result.created_at,
    )


@router.post("", response_model=ScanAnalysisResponse, status_code=status.HTTP_201_CREATED)
async def create_scan(
    payload: ScanRequest,
    request: Request,
    _: None = Depends(enforce_scan_rate_limit),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ScanAnalysisResponse:
    if not payload.content.strip() and not (payload.url and payload.url.strip()):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide message content or a URL to scan.",
        )

    # Load user privacy & region preferences
    setting_res = await db.execute(select(AppSetting).where(AppSetting.user_id == current_user.id))
    user_setting = setting_res.scalar_one_or_none()
    settings = get_settings()
    retention_days = user_setting.retention_days if user_setting else settings.DEFAULT_RETENTION_DAYS
    store_raw = user_setting.store_raw_content if user_setting else settings.STORE_RAW_CONTENT_DEFAULT
    region_code = user_setting.region_code if user_setting else "IN"

    analysis = await run_detection_pipeline(
        scan_mode=payload.scan_mode,
        content=payload.content,
        url=payload.url,
        sender_email=payload.sender_email,
        sender_name=payload.sender_name,
        subject=payload.subject,
        headers_text=payload.headers_text,
        links=payload.links,
        region_code=region_code,
    )

    raw_source = (payload.content or payload.url or "").strip()
    content_hash = hashlib.sha256(raw_source.encode("utf-8")).hexdigest()
    now = datetime.now(UTC)

    record = ScanRecord(
        user_id=current_user.id,
        scan_mode=payload.scan_mode,
        content_hash=content_hash,
        redacted_preview=analysis.sanitized_preview[:250],
        raw_content=raw_source[:20000] if store_raw else None,
        retention_days=retention_days,
        expires_at=now + timedelta(days=retention_days),
    )
    db.add(record)
    await db.flush()

    summary_json = {
        "what_was_detected": analysis.explanation.what_was_detected,
        "why_suspicious": analysis.explanation.why_suspicious,
        "specific_indicators": analysis.explanation.specific_indicators,
        "uncertain_information": analysis.explanation.uncertain_information,
        "potential_impact": analysis.explanation.potential_impact,
        "recommended_actions": analysis.explanation.recommended_actions,
        "ai_provider_used": analysis.explanation.ai_provider_used,
        "score_disclaimer": analysis.score.score_disclaimer,
        "prompt_injection_detected": analysis.prompt_injection_detected,
    }
    guidance_json = {
        "emergency_actions": analysis.guidance.emergency_actions,
        "general_awareness": analysis.guidance.general_awareness,
        "reporting_channels": analysis.guidance.reporting_channels,
    }

    scan_result = ScanResult(
        scan_id=record.id,
        risk_score=analysis.score.risk_score,
        risk_level=analysis.score.risk_level,
        scam_category=analysis.score.scam_category,
        confidence_level=analysis.score.confidence_level,
        summary_json=summary_json,
        missing_info_json=analysis.score.missing_information,
        guidance_json=guidance_json,
        analyzed_urls_json=analysis.analyzed_urls,
    )
    db.add(scan_result)
    await db.flush()

    for sig in analysis.signals:
        db.add(
            DetectionIndicator(
                result_id=scan_result.id,
                layer=sig.layer,
                indicator_type=sig.indicator_type,
                severity=sig.severity,
                title=sig.title,
                description=sig.description,
                evidence_snippet=sig.evidence_snippet[:295],
                weight=sig.weight,
            )
        )

    for ti in analysis.threat_intel:
        db.add(
            ThreatIntelRecord(
                result_id=scan_result.id,
                provider=ti.provider,
                status=ti.status,
                verdict=ti.verdict,
                raw_summary_json=ti.details,
            )
        )

    await log_audit_event(
        db,
        action="scan.created",
        resource_type="scan",
        resource_id=record.id,
        user_id=current_user.id,
        client_ip=request.client.host if request.client else None,
        details={"scan_mode": payload.scan_mode, "risk_level": analysis.score.risk_level},
    )
    await db.commit()

    full_record = await _load_scan_with_relations(db, record.id, current_user.id)
    assert full_record is not None and full_record.result is not None
    return _to_analysis_response(full_record, full_record.result)


@router.get("", response_model=ScanHistoryListResponse)
async def list_scans(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    risk_level: str | None = Query(default=None),
    scan_mode: str | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    date_from: str | None = Query(default=None, max_length=32),
    sort_by: str = Query(default="date_desc"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ScanHistoryListResponse:
    base_query = (
        select(ScanRecord, ScanResult)
        .join(ScanResult, ScanResult.scan_id == ScanRecord.id)
        .where(ScanRecord.user_id == current_user.id)
    )
    if risk_level:
        base_query = base_query.where(ScanResult.risk_level == risk_level)
    if scan_mode:
        base_query = base_query.where(ScanRecord.scan_mode == scan_mode)
    if search and search.strip():
        term = f"%{search.strip()}%"
        base_query = base_query.where(
            or_(
                ScanRecord.redacted_preview.ilike(term),
                ScanResult.scam_category.ilike(term),
            )
        )
    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from).replace(tzinfo=UTC)
            base_query = base_query.where(ScanRecord.created_at >= dt_from)
        except ValueError:
            pass

    count_query = select(func.count()).select_from(base_query.subquery())
    total = int((await db.execute(count_query)).scalar() or 0)

    order_clause: ColumnElement[Any] = desc(ScanRecord.created_at)
    if sort_by == "date_asc":
        order_clause = asc(ScanRecord.created_at)
    elif sort_by == "risk_desc":
        order_clause = desc(ScanResult.risk_score)

    rows = (
        await db.execute(
            base_query.order_by(order_clause).offset(offset).limit(limit)
        )
    ).all()

    items = [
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
        for rec, res in rows
    ]
    return ScanHistoryListResponse(items=items, total=total)


@router.get("/{scan_id}", response_model=ScanAnalysisResponse)
async def get_scan_detail(
    scan_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ScanAnalysisResponse:
    record = await _load_scan_with_relations(db, scan_id, current_user.id)
    if not record or not record.result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan record not found")
    return _to_analysis_response(record, record.result)


@router.delete("/{scan_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
async def delete_scan(
    scan_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    res = await db.execute(
        select(ScanRecord).where(ScanRecord.id == scan_id, ScanRecord.user_id == current_user.id)
    )
    record = res.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan record not found")
    await db.delete(record)
    await log_audit_event(
        db,
        action="scan.deleted",
        resource_type="scan",
        resource_id=scan_id,
        user_id=current_user.id,
        client_ip=request.client.host if request.client else None,
    )
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

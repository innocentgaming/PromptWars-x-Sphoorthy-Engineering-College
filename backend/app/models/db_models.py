"""
Normalized SQLAlchemy ORM models for ScamShield AI.

Includes:
- users
- user_sessions
- scan_records
- scan_results
- detection_indicators
- threat_intel_records
- user_reports
- audit_events
- app_settings
"""

from __future__ import annotations

import uuid
from datetime import datetime, UTC

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(UTC)


def _uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="user", nullable=False)  # user | admin
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    sessions: Mapped[list[UserSession]] = relationship(back_populates="user", cascade="all, delete-orphan")
    scans: Mapped[list[ScanRecord]] = relationship(back_populates="user", cascade="all, delete-orphan")
    settings: Mapped[AppSetting | None] = relationship(back_populates="user", uselist=False, cascade="all, delete-orphan")


class UserSession(Base):
    __tablename__ = "user_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    token_jti: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    ip_hash: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    user_agent: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    user: Mapped[User] = relationship(back_populates="sessions")


class ScanRecord(Base):
    __tablename__ = "scan_records"
    __table_args__ = (
        Index("ix_scan_records_user_created", "user_id", "created_at"),
        Index("ix_scan_records_expires", "expires_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    scan_mode: Mapped[str] = mapped_column(String(32), index=True, nullable=False)  # text | url | email | offer | social_engineering
    content_hash: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    redacted_preview: Mapped[str] = mapped_column(String(256), default="", nullable=False)
    raw_content: Mapped[str | None] = mapped_column(Text, nullable=True)  # Null by default for privacy
    retention_days: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    user: Mapped[User] = relationship(back_populates="scans")
    result: Mapped[ScanResult | None] = relationship(back_populates="scan", uselist=False, cascade="all, delete-orphan")


class ScanResult(Base):
    __tablename__ = "scan_results"
    __table_args__ = (
        Index("ix_scan_results_risk_level", "risk_level"),
        Index("ix_scan_results_category", "scam_category"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    scan_id: Mapped[str] = mapped_column(String(36), ForeignKey("scan_records.id", ondelete="CASCADE"), unique=True, nullable=False)
    risk_score: Mapped[int] = mapped_column(Integer, nullable=False)
    risk_level: Mapped[str] = mapped_column(String(20), nullable=False)
    scam_category: Mapped[str] = mapped_column(String(40), nullable=False)
    confidence_level: Mapped[str] = mapped_column(String(20), nullable=False)
    summary_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    missing_info_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    guidance_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    analyzed_urls_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    scan: Mapped[ScanRecord] = relationship(back_populates="result")
    indicators: Mapped[list[DetectionIndicator]] = relationship(back_populates="result", cascade="all, delete-orphan")
    threat_intel_records: Mapped[list[ThreatIntelRecord]] = relationship(back_populates="result", cascade="all, delete-orphan")


class DetectionIndicator(Base):
    __tablename__ = "detection_indicators"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    result_id: Mapped[str] = mapped_column(String(36), ForeignKey("scan_results.id", ondelete="CASCADE"), index=True, nullable=False)
    layer: Mapped[str] = mapped_column(String(32), nullable=False)
    indicator_type: Mapped[str] = mapped_column(String(64), nullable=False)
    severity: Mapped[str] = mapped_column(String(20), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_snippet: Mapped[str] = mapped_column(String(300), default="", nullable=False)
    weight: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    result: Mapped[ScanResult] = relationship(back_populates="indicators")


class ThreatIntelRecord(Base):
    __tablename__ = "threat_intel_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    result_id: Mapped[str] = mapped_column(String(36), ForeignKey("scan_results.id", ondelete="CASCADE"), index=True, nullable=False)
    provider: Mapped[str] = mapped_column(String(40), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False)
    verdict: Mapped[str] = mapped_column(String(20), nullable=False)
    raw_summary_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    result: Mapped[ScanResult] = relationship(back_populates="threat_intel_records")


class UserReport(Base):
    __tablename__ = "user_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    scan_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("scan_records.id", ondelete="SET NULL"), nullable=True)
    report_type: Mapped[str] = mapped_column(String(40), nullable=False)  # scam_confirmed | false_positive | false_negative | phishing_url
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="submitted", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class AuditEvent(Base):
    __tablename__ = "audit_events"
    __table_args__ = (
        Index("ix_audit_events_user_created", "user_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    resource_type: Mapped[str] = mapped_column(String(40), nullable=False)
    resource_id: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    ip_hash: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    details_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class AppSetting(Base):
    __tablename__ = "app_settings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    theme: Mapped[str] = mapped_column(String(16), default="dark", nullable=False)
    retention_days: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    store_raw_content: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    region_code: Mapped[str] = mapped_column(String(8), default="IN", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    user: Mapped[User] = relationship(back_populates="settings")

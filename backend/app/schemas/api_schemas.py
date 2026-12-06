"""Pydantic v2 request and response schemas for ScamShield AI API."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator


# --- Auth ---
class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserProfile(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    role: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class VerifyEmailRequest(BaseModel):
    email: EmailStr
    token: str = Field(min_length=4, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class SessionOut(BaseModel):
    id: str
    user_agent: str
    created_at: datetime
    expires_at: datetime
    is_current: bool


class AdminUserUpdateRequest(BaseModel):
    is_active: bool | None = None
    role: Literal["user", "admin"] | None = None


# --- Scanner ---
ScanMode = Literal["text", "url", "email", "offer", "social_engineering"]


class ScanRequest(BaseModel):
    scan_mode: ScanMode
    content: str = Field(default="", max_length=20000)
    url: str | None = Field(default=None, max_length=2048)
    sender_email: str | None = Field(default=None, max_length=320)
    sender_name: str | None = Field(default=None, max_length=200)
    subject: str | None = Field(default=None, max_length=500)
    headers_text: str | None = Field(default=None, max_length=8000)
    links: list[str] = Field(default_factory=list, max_length=15)

    @field_validator("content")
    @classmethod
    def check_content_or_url(cls, v: str) -> str:
        return v


class IndicatorOut(BaseModel):
    layer: str
    indicator_type: str
    severity: str
    title: str
    description: str
    evidence_snippet: str
    weight: float


class ThreatIntelOut(BaseModel):
    provider: str
    status: str
    verdict: str
    details: dict


class ExplanationOut(BaseModel):
    what_was_detected: str
    why_suspicious: str
    specific_indicators: list[str]
    uncertain_information: list[str]
    potential_impact: str
    recommended_actions: list[str]
    ai_provider_used: str


class GuidanceOut(BaseModel):
    emergency_actions: list[str]
    general_awareness: list[str]
    reporting_channels: list[str]


class ScanAnalysisResponse(BaseModel):
    scan_id: str
    scan_mode: str
    redacted_preview: str
    risk_score: int
    risk_level: str
    scam_category: str
    confidence_level: str
    score_disclaimer: str
    missing_information: list[str]
    indicators: list[IndicatorOut]
    threat_intel: list[ThreatIntelOut]
    explanation: ExplanationOut
    guidance: GuidanceOut
    analyzed_urls: list[str]
    prompt_injection_detected: bool
    analyzed_at: datetime


# --- History ---
class ScanHistoryItem(BaseModel):
    scan_id: str
    scan_mode: str
    redacted_preview: str
    risk_score: int
    risk_level: str
    scam_category: str
    confidence_level: str
    created_at: datetime


class ScanHistoryListResponse(BaseModel):
    items: list[ScanHistoryItem]
    total: int


# --- Reports ---
class ReportCreateRequest(BaseModel):
    scan_id: str | None = None
    report_type: Literal["scam_confirmed", "false_positive", "false_negative", "phishing_url"]
    notes: str = Field(default="", max_length=2000)


class ReportOut(BaseModel):
    id: str
    scan_id: str | None
    report_type: str
    notes: str
    status: str
    created_at: datetime


class ContactRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    message: str = Field(min_length=5, max_length=2000)


# --- Settings ---
class SettingsUpdateRequest(BaseModel):
    theme: Literal["dark", "light"] | None = None
    retention_days: int | None = Field(default=None, ge=1, le=365)
    store_raw_content: bool | None = None
    region_code: str | None = Field(default=None, min_length=2, max_length=8)


class SettingsOut(BaseModel):
    theme: str
    retention_days: int
    store_raw_content: bool
    region_code: str


# --- Dashboard & Admin ---
class DashboardStatsResponse(BaseModel):
    total_scans: int
    threats_detected: int
    critical_alerts: int
    low_risk_scans: int
    risk_distribution: dict[str, int]
    category_distribution: dict[str, int]
    recent_scans: list[ScanHistoryItem]
    daily_trends: list[dict]
    provider_health: dict[str, str]


class AdminOverviewResponse(BaseModel):
    total_users: int
    total_scans: int
    total_reports: int
    critical_scans: int
    users: list[dict]
    model_metrics: dict
    recent_audit_events: list[dict]
    recent_reports: list[dict]

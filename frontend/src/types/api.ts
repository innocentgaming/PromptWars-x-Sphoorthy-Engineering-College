export type ScanMode = 'text' | 'url' | 'email' | 'offer' | 'social_engineering';
export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: 'user' | 'admin';
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface ScanRequest {
  scan_mode: ScanMode;
  content: string;
  url?: string;
  sender_email?: string;
  sender_name?: string;
  subject?: string;
  headers_text?: string;
  links?: string[];
}

export interface Indicator {
  layer: string;
  indicator_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  evidence_snippet: string;
  weight: number;
}

export interface ThreatIntelRecord {
  provider: string;
  status: 'available' | 'unavailable' | 'skipped';
  verdict: 'malicious' | 'suspicious' | 'clean' | 'unknown';
  details: Record<string, unknown>;
}

export interface Explanation {
  what_was_detected: string;
  why_suspicious: string;
  specific_indicators: string[];
  uncertain_information: string[];
  potential_impact: string;
  recommended_actions: string[];
  ai_provider_used: string;
}

export interface Guidance {
  emergency_actions: string[];
  general_awareness: string[];
  reporting_channels: string[];
}

export interface ScanAnalysisResponse {
  scan_id: string;
  scan_mode: ScanMode;
  redacted_preview: string;
  risk_score: number;
  risk_level: RiskLevel;
  scam_category: string;
  confidence_level: string;
  score_disclaimer: string;
  missing_information: string[];
  indicators: Indicator[];
  threat_intel: ThreatIntelRecord[];
  explanation: Explanation;
  guidance: Guidance;
  analyzed_urls: string[];
  prompt_injection_detected: boolean;
  analyzed_at: string;
}

export interface ScanHistoryItem {
  scan_id: string;
  scan_mode: ScanMode;
  redacted_preview: string;
  risk_score: number;
  risk_level: RiskLevel;
  scam_category: string;
  confidence_level: string;
  created_at: string;
}

export interface DashboardStats {
  total_scans: number;
  threats_detected: number;
  critical_alerts: number;
  low_risk_scans: number;
  risk_distribution: Record<string, number>;
  category_distribution: Record<string, number>;
  recent_scans: ScanHistoryItem[];
  daily_trends: Array<{ date: string; scans: number; threats: number }>;
  provider_health: Record<string, string>;
}

export interface SessionInfo {
  id: string;
  user_agent: string;
  created_at: string;
  expires_at: string;
  is_current: boolean;
}

export interface AdminUserItem {
  id: string;
  email: string;
  full_name: string;
  role: 'user' | 'admin';
  is_active: boolean;
  created_at: string;
}

export interface UserSettings {
  theme: 'dark' | 'light';
  retention_days: number;
  store_raw_content: boolean;
  region_code: string;
}

export interface UserReport {
  id: string;
  scan_id: string | null;
  report_type: string;
  notes: string;
  status: string;
  created_at: string;
}

export interface AdminOverview {
  total_users: number;
  total_scans: number;
  total_reports: number;
  critical_scans: number;
  users: AdminUserItem[];
  model_metrics: Record<string, unknown>;
  recent_audit_events: Array<{
    id: string;
    action: string;
    resource_type: string;
    resource_id: string;
    created_at: string;
  }>;
  recent_reports: Array<{
    id: string;
    report_type: string;
    status: string;
    notes: string;
    created_at: string;
  }>;
}

export interface ChatResponse {
  reply: string;
  provider_used: string;
  suggested_actions: string[];
  detected_risk_score?: number | null;
  detected_risk_level?: string | null;
}

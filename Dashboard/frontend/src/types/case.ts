// Mirrors backend/app/schemas/case.py

export type Classification = "Legitimate" | "Suspicious" | "Phishing" | (string & {});
export type Priority = "Critical" | "High" | "Medium" | "Low" | (string & {});

export interface Attachment {
  id: string;
  name: string;
  content_type: string;
  size: number;
  is_inline: boolean;
}

export interface EmailHeader {
  name: string;
  value: string;
}

export interface EmailDetails {
  message_id: string;
  sender: string;
  sender_domain: string;
  subject: string;
  body: string;
  received_time: string | null;
  urls: string[];
  has_attachments: boolean;
  attachments: Attachment[];
  headers: EmailHeader[];
}

export interface ContextFlags {
  sender_domain: string;
  urls: string[];
  contains_urls: boolean;
  urgent_language: boolean;
  credential_request: boolean;
  ip_address_urls: string[];
}

export interface Indicator {
  name: string;
  detail: string | null;
  severity: "high" | "medium" | "low" | null | (string & {});
}

export interface AIAnalysis {
  classification: Classification;
  risk_score: number;
  reasoning: string;
  indicators: Indicator[];
  model: string | null;
  analyzed_at: string | null;
}

export interface AnalystNote {
  user_id: number | null;
  text: string;
}

export interface CaseSummary {
  ticket_id: number;
  date_time: string;
  review_process: string | null;
  ticket_status: string | null;
  ticket_priority: Priority;
  subject: string;
  sender: string;
  classification: Classification | null;
  risk_score: number | null;
}

export interface CaseDetail {
  ticket_id: number;
  date_time: string;
  review_process: string | null;
  ticket_status: string | null;
  ticket_priority: Priority;
  assigned_user_id: number | null;
  notes: AnalystNote[];
  email: EmailDetails;
  context: ContextFlags;
  ai_analysis: AIAnalysis | null;
}

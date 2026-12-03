

from typing import Any, List, Optional

from pydantic import BaseModel, Field, field_validator


class Attachment(BaseModel):
    id: str = ""
    name: str = ""
    content_type: str = ""
    size: int = 0
    is_inline: bool = False


class EmailHeader(BaseModel):
    name: str
    value: str


class EmailDetails(BaseModel):
    """Matches the JSON output of EventHandler.handle_inbox_event()."""

    message_id: str = ""
    sender: str = ""
    sender_domain: str = ""
    subject: str = ""
    body: str = ""
    received_time: Optional[str] = None
    urls: List[str] = Field(default_factory=list)
    has_attachments: bool = False
    attachments: List[Attachment] = Field(default_factory=list)
    headers: List[EmailHeader] = Field(default_factory=list)


class ContextFlags(BaseModel):
    """Matches the "context" block built by Context.feature_extractor."""

    sender_domain: str = ""
    urls: List[str] = Field(default_factory=list)
    contains_urls: bool = False
    urgent_language: bool = False
    credential_request: bool = False
    ip_address_urls: List[str] = Field(default_factory=list)


class Indicator(BaseModel):
    name: str
    detail: Optional[str] = None
    severity: Optional[str] = None


class AIAnalysis(BaseModel):
    """Matches the JSON object returned by Context.api_client.analyze_context()."""

    classification: str = "Suspicious"
    risk_score: int = Field(default=0, ge=0, le=100)
    reasoning: str = ""
    indicators: List[Indicator] = Field(default_factory=list)
    model: Optional[str] = None
    analyzed_at: Optional[str] = None

    @field_validator("indicators", mode="before")
    @classmethod
    def coerce_indicators(cls, value: Any) -> Any:
        """The model sometimes returns indicators as plain strings."""
        if not isinstance(value, list):
            return []
        coerced = []
        for item in value:
            if isinstance(item, str):
                coerced.append({"name": item})
            elif isinstance(item, dict):
                name = item.get("name") or item.get("type") or item.get("indicator") or "Indicator"
                coerced.append({
                    "name": name,
                    "detail": item.get("detail") or item.get("description"),
                    "severity": item.get("severity"),
                })
        return coerced


class AnalystNote(BaseModel):

    user_id: Optional[int] = None
    text: str = ""


class CaseSummary(BaseModel):

    ticket_id: int
    date_time: str
    review_process: Optional[str] = None
    ticket_status: Optional[str] = None
    ticket_priority: str
    subject: str = ""
    sender: str = ""
    classification: Optional[str] = None
    risk_score: Optional[int] = None


class CaseDetail(BaseModel):

    # Dashboard_Main
    ticket_id: int
    date_time: str
    review_process: Optional[str] = None
    ticket_status: Optional[str] = None
    ticket_priority: str

    # Personel_to_Ticket Priority_Link
    assigned_user_id: Optional[int] = None
    notes: List[AnalystNote] = Field(default_factory=list)

    # EventHandler + Context + AI
    email: EmailDetails = Field(default_factory=EmailDetails)
    context: ContextFlags = Field(default_factory=ContextFlags)
    ai_analysis: Optional[AIAnalysis] = None

    def to_summary(self) -> CaseSummary:
        return CaseSummary(
            ticket_id=self.ticket_id,
            date_time=self.date_time,
            review_process=self.review_process,
            ticket_status=self.ticket_status,
            ticket_priority=self.ticket_priority,
            subject=self.email.subject,
            sender=self.email.sender,
            classification=self.ai_analysis.classification if self.ai_analysis else None,
            risk_score=self.ai_analysis.risk_score if self.ai_analysis else None,
        )

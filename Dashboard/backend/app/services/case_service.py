"""
Case Service
Phishing Spot - Dashboard API

Business rules for the dashboard: what goes in the queue,
how cases are ordered, and how the catalogue is searched.
"""

import re
from datetime import datetime
from typing import List, Optional

from app.database.repository import CaseRepository
from app.schemas.case import CaseDetail, CaseSummary

PRIORITY_RANK = {"critical": 0, "high": 1, "medium": 2, "low": 3}
CLOSED_STATUSES = {"closed", "resolved", "complete", "completed"}

DATE_FORMATS = (
    "%m/%d/%Y %I:%M %p",
    "%m/%d/%Y %I:%M:%S %p",
    "%m/%d/%Y %H:%M",
    "%Y-%m-%dT%H:%M:%SZ",
    "%Y-%m-%dT%H:%M:%S",
    "%Y-%m-%d %H:%M:%S",
    "%b %d %Y %I:%M%p",
)


def parse_date_time(value: Optional[str]) -> datetime:
    if not value:
        return datetime.min
    cleaned = re.sub(r"\s+", " ", value.strip())
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(cleaned, fmt)
        except ValueError:
            continue
    return datetime.min


def is_open(case: CaseDetail) -> bool:
    return (case.ticket_status or "open").strip().lower() not in CLOSED_STATUSES


def _risk(case: CaseDetail) -> int:
    return case.ai_analysis.risk_score if case.ai_analysis else 0


def get_queue(repo: CaseRepository) -> List[CaseSummary]:
    """Open cases: highest priority first, then highest risk, then oldest."""
    cases = [case for case in repo.list_cases() if is_open(case)]
    cases.sort(
        key=lambda case: (
            PRIORITY_RANK.get(case.ticket_priority.strip().lower(), 99),
            -_risk(case),
            parse_date_time(case.date_time),
        )
    )
    return [case.to_summary() for case in cases]


def list_cases(
    repo: CaseRepository,
    status: str = "all",
    search: Optional[str] = None,
) -> List[CaseSummary]:
    """Cases newest first, filtered by status (open | closed | all) and search text."""
    cases = repo.list_cases()

    if status == "open":
        cases = [case for case in cases if is_open(case)]
    elif status == "closed":
        cases = [case for case in cases if not is_open(case)]

    if search:
        term = search.strip().lower()
        cases = [
            case
            for case in cases
            if term in str(case.ticket_id)
            or term in case.email.subject.lower()
            or term in case.email.sender.lower()
            or term in (case.ai_analysis.classification.lower() if case.ai_analysis else "")
        ]

    cases.sort(key=lambda case: parse_date_time(case.date_time), reverse=True)
    return [case.to_summary() for case in cases]


def get_case(repo: CaseRepository, ticket_id: int) -> Optional[CaseDetail]:
    return repo.get_case(ticket_id)

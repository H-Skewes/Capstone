

import json
import logging
from typing import Dict, List, Optional, Protocol

from app.config import settings
from app.schemas.case import CaseDetail

logger = logging.getLogger(__name__)


class CaseRepository(Protocol):
    def list_cases(self) -> List[CaseDetail]: ...

    def get_case(self, ticket_id: int) -> Optional[CaseDetail]: ...


class MockCaseRepository:
    def __init__(self, path=settings.SAMPLE_DATA_PATH):
        raw = json.loads(path.read_text(encoding="utf-8"))
        self._cases: Dict[int, CaseDetail] = {
            case.ticket_id: case for case in (CaseDetail(**item) for item in raw)
        }

    def list_cases(self) -> List[CaseDetail]:
        return list(self._cases.values())

    def get_case(self, ticket_id: int) -> Optional[CaseDetail]:
        return self._cases.get(ticket_id)


CASE_QUERY = """
SELECT
    m.Ticket_ID,
    m.Date_Time,
    m.Review_Process,
    m.Ticket_Status,
    m.Ticket_Priority,
    p.USER_ID,
    a.Email_JSON,
    a.Context_JSON,
    a.Analysis_JSON
FROM dbo.Dashboard_Main AS m
LEFT JOIN dbo.Personel_to_Ticket AS p ON p.Ticket_ID = m.Ticket_ID
LEFT JOIN dbo.Case_Analysis AS a ON a.Ticket_ID = m.Ticket_ID
"""

NOTES_QUERY = "SELECT Ticket_ID, USER_ID, Text_Included FROM dbo.Priority_Link"


def _load_json(value) -> dict:
    if not value:
        return {}
    try:
        parsed = json.loads(value)
        return parsed if isinstance(parsed, dict) else {}
    except (TypeError, json.JSONDecodeError):
        logger.warning("Skipping invalid JSON column value")
        return {}


class SqlCaseRepository:
    def _fetch(self, ticket_id: Optional[int] = None) -> List[CaseDetail]:
        from app.database.connection import get_connection

        query = CASE_QUERY
        notes_query = NOTES_QUERY
        params: tuple = ()
        if ticket_id is not None:
            query += " WHERE m.Ticket_ID = ?"
            notes_query += " WHERE Ticket_ID = ?"
            params = (ticket_id,)

        with get_connection() as connection:
            cursor = connection.cursor()
            rows = cursor.execute(query, params).fetchall()
            note_rows = cursor.execute(notes_query, params).fetchall()

        notes: Dict[int, list] = {}
        for note in note_rows:
            notes.setdefault(note.Ticket_ID, []).append(
                {"user_id": note.USER_ID, "text": note.Text_Included or ""}
            )

        cases: Dict[int, CaseDetail] = {}
        for row in rows:
            if row.Ticket_ID in cases:  # one ticket can have several personnel rows
                continue
            analysis = _load_json(row.Analysis_JSON)
            cases[row.Ticket_ID] = CaseDetail(
                ticket_id=row.Ticket_ID,
                date_time=row.Date_Time,
                review_process=row.Review_Process,
                ticket_status=row.Ticket_Status,
                ticket_priority=row.Ticket_Priority,
                assigned_user_id=row.USER_ID,
                notes=notes.get(row.Ticket_ID, []),
                email=_load_json(row.Email_JSON),
                context=_load_json(row.Context_JSON),
                ai_analysis=analysis or None,
            )
        return list(cases.values())

    def list_cases(self) -> List[CaseDetail]:
        return self._fetch()

    def get_case(self, ticket_id: int) -> Optional[CaseDetail]:
        results = self._fetch(ticket_id)
        return results[0] if results else None


_repository: Optional[CaseRepository] = None


def get_repository() -> CaseRepository:
    """FastAPI dependency. Chooses the data source from DATA_SOURCE."""
    global _repository
    if _repository is None:
        if settings.DATA_SOURCE == "sql":
            _repository = SqlCaseRepository()
        else:
            _repository = MockCaseRepository()
        logger.info("Using %s case repository", type(_repository).__name__)
    return _repository

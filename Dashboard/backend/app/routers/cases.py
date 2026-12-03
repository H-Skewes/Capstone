

from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.repository import CaseRepository, get_repository
from app.schemas.case import CaseDetail, CaseSummary
from app.services import case_service

router = APIRouter(prefix="/api/cases", tags=["cases"])


@router.get("/queue", response_model=List[CaseSummary])
def get_queue(repo: CaseRepository = Depends(get_repository)):
    """Open cases waiting on the SOC, ordered by priority and risk."""
    return case_service.get_queue(repo)


@router.get("", response_model=List[CaseSummary])
def list_cases(
    status: Literal["open", "closed", "all"] = "all",
    search: Optional[str] = Query(default=None, max_length=200),
    repo: CaseRepository = Depends(get_repository),
):
    """All cases, newest first. Use status=closed for the previous cases catalogue."""
    return case_service.list_cases(repo, status=status, search=search)


@router.get("/{ticket_id}", response_model=CaseDetail)
def get_case(ticket_id: int, repo: CaseRepository = Depends(get_repository)):
    """Full case: ticket record, extracted email, context flags and AI analysis."""
    case = case_service.get_case(repo, ticket_id)
    if case is None:
        raise HTTPException(status_code=404, detail=f"Case {ticket_id} was not found")
    return case

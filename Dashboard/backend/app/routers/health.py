
import logging

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.config import settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check():
    logging.debug("Health check endpoint called")
    return JSONResponse(
        content={"Health_status": "ok", "data_source": settings.DATA_SOURCE},
        status_code=200,
    )

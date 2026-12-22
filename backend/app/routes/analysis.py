from typing import Annotated

from fastapi import APIRouter, Body, HTTPException

from app.config import AI_PROVIDER
from app.schemas.analysis import AnalyzeRequest, AnalysisResponse
from app.services.ai_service import analyze_live

from app.services.mock_provider import (
    analyze_mock,
    BOOKING,
    CAFE,
    EXCLUSION
)
router = APIRouter(
    prefix="/api",
    tags=["Brief Review"]
)

examples = {
    "Booking": {
        "summary": "Booking form request",
        "value": {"message": BOOKING}
    },
    "Cafe": {
        "summary": "Cafe website request",
        "value": {"message": CAFE}
    },
    "Exclusion": {
        "summary": "Website without gallery",
        "value": {"message": EXCLUSION}
    }
}


@router.post(
    "/analyze",
    response_model=AnalysisResponse
)
def analyze(
    request: Annotated[
        AnalyzeRequest,
        Body(openapi_examples=examples)
    ]
) -> AnalysisResponse:

    if AI_PROVIDER == "mock":
        return analyze_mock(request.message)

    if AI_PROVIDER == "adaption":
        return analyze_live(request.message)

    raise HTTPException(
        status_code=503,
        detail="AI provider is unavailable."
    )
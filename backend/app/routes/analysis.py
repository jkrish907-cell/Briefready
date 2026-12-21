from fastapi import APIRouter

from app.config import AI_PROVIDER

from app.schemas.analysis import (
    AnalyzeRequest,
    AnalysisResponse
)

from app.services.mock_provider import analyze_mock
from app.services.ai_service import analyze_live

router = APIRouter(
    prefix="/api",
    tags=["Brief Review"]
)


@router.post(
    "/analyze",
    response_model=AnalysisResponse
)
def analyze(request: AnalyzeRequest) -> AnalysisResponse:

    if AI_PROVIDER == "mock":
        return analyze_mock(request.message)

    return analyze_live(request.message)
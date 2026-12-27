from fastapi import APIRouter, HTTPException

from app.config import AI_PROVIDER
from app.schemas.proposal import ProposeRequest, ProposeResponse
from app.services.proposal_service import propose_live, propose_mock

router = APIRouter(prefix="/api", tags=["Proposals"])


@router.post("/propose", response_model=ProposeResponse)
def propose(request: ProposeRequest) -> ProposeResponse:
    if AI_PROVIDER == "mock":
        return propose_mock(request)
    if AI_PROVIDER == "adaption":
        return propose_live(request)
    raise HTTPException(503, "AI provider is unavailable.")

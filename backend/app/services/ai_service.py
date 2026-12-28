from time import perf_counter
from uuid import uuid4

import httpx
from fastapi import HTTPException
from pydantic import ValidationError

from app.config import ADAPTION_API_KEY, AI_TIMEOUT, AI_MAX_OUTPUT_TOKENS, MODEL_NAME
from app.schemas.ai_response import AIResponse
from app.schemas.analysis import AnalysisResponse
from app.schemas.enums import RequirementStatus
from app.schemas.ownership import Owner
from app.schemas.question import ClarificationQuestion
from app.schemas.requirement import Requirement
from app.services.prompts import SYSTEM_PROMPT
from app.services.evidence_check import verify_quotes

ADAPTION_URL = "https://api.prod.adaptionlabs.ai/api/v1/responses"


def call_model(instructions: str, user_input: str) -> str:
    """Send one request to the AI provider and return its text."""
    if not ADAPTION_API_KEY:
        raise HTTPException(503, "AI service configuration error.")

    headers = {"Authorization": f"Bearer {ADAPTION_API_KEY}"}
    payload = {
        "model": MODEL_NAME,
        "instructions": instructions,
        "input": user_input,
        "store": False,
        "max_output_tokens": AI_MAX_OUTPUT_TOKENS,
    }
    try:
        response = httpx.post(ADAPTION_URL, headers=headers, json=payload, timeout=AI_TIMEOUT)
        response.raise_for_status()
    except httpx.TimeoutException as exc:
        raise HTTPException(504, "AI request timed out. Please retry.") from exc
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        if status == 429:
            raise HTTPException(429, "Too many requests. Please retry later.") from exc
        if status in {401, 403}:
            raise HTTPException(503, "AI service configuration error.") from exc
        raise HTTPException(502, "AI provider returned an error.") from exc
    except httpx.RequestError as exc:
        raise HTTPException(503, "Unable to connect to the AI service.") from exc

    try:
        data = response.json()
    except ValueError as exc:
        raise HTTPException(502, "AI provider returned invalid JSON.") from exc
    if not isinstance(data, dict):
        raise HTTPException(502, "Unexpected AI response format.")
    if data.get("status") != "completed":
        raise HTTPException(502, "AI generation was incomplete. Please retry.")

    output_text = data.get("output_text")
    # Some responses expose text only in assistant message content.
    if not output_text and isinstance(data.get("output"), list):
        output_text = "".join(
            part["text"]
            for block in data["output"]
            if isinstance(block, dict) and block.get("type") == "message"
            and isinstance(block.get("content"), list)
            for part in block["content"]
            if isinstance(part, dict) and part.get("type") == "output_text"
            and isinstance(part.get("text"), str)
        )
    if not isinstance(output_text, str) or not output_text.strip():
        raise HTTPException(502, "AI returned an empty response.")
    return output_text


def request_ai(message: str) -> AIResponse:
    output_text = call_model(SYSTEM_PROMPT, message)
    try:
        return AIResponse.model_validate_json(output_text)
    except ValidationError as exc:
        raise HTTPException(502, "AI returned an invalid brief. Please retry.") from exc


def question_priority(status: RequirementStatus) -> str:
    """Contradictions and missing decisions block work; vague wording matters less."""
    if status in {RequirementStatus.CONFLICT, RequirementStatus.MISSING}:
        return "high"
    if status == RequirementStatus.UNCLEAR:
        return "medium"
    return "low"


def build_analysis(message: str, result: AIResponse) -> AnalysisResponse:
    message_id = f"msg_{uuid4().hex}"
    requirements, questions, warnings = [], [], []
    for item in result.items:
        evidence, issues = [], []
        if item.quote:
            evidence, issues = verify_quotes(
                message=message, message_id=message_id, quotes=[item.quote]
            )
        warnings.extend(f"{item.title}: {issue}" for issue in issues)
        status = item.status
        question = (item.question or "").strip()
        if status in {RequirementStatus.CONFIRMED, RequirementStatus.EXCLUDED} and not evidence:
            status = RequirementStatus.UNCLEAR
            if not question:
                question = f"Should we include {item.title} in the project?"

        requirement = Requirement(
            title=item.title, description=item.description, status=status,
            source="ai_extracted", evidence=evidence,
            owner=Owner(role=item.owner, assignment="suggested"),
            is_deliverable=(
                item.deliverable and status == RequirementStatus.CONFIRMED
                and bool(evidence) and item.owner != "client"
            ),
            requires_review=True, review_reasons=issues,
        )
        requirements.append(requirement)
        if question:
            questions.append(ClarificationQuestion(
                question=question, requirement_ids=[requirement.id],
                priority=question_priority(status),
            ))
    return AnalysisResponse(
        message_id=message_id, message=message, requirements=requirements,
        questions=questions, warnings=warnings
    )


def analyze_live(message: str) -> AnalysisResponse:
    start = perf_counter()
    result = request_ai(message)
    ai_end = perf_counter()
    analysis = build_analysis(message, result)
    end = perf_counter()
    print(f"AI time: {ai_end - start:.2f}s")
    print(f"Processing time: {(end - ai_end) * 1000:.2f}ms")
    print(f"Total time: {end - start:.2f}s")
    return analysis

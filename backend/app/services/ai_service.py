from uuid import uuid4

import httpx

from app.config import (
    ADAPTION_API_KEY,
    MODEL_NAME,
    AI_TIMEOUT,
    AI_MAX_OUTPUT_TOKENS
)

from app.schemas.ai_response import AIResponse
from app.schemas.analysis import AnalysisResponse
from app.schemas.requirement import Requirement
from app.schemas.question import ClarificationQuestion
from app.schemas.ownership import Owner
from app.schemas.enums import RequirementStatus

from app.services.prompts import SYSTEM_PROMPT
from app.services.evidence_check import verify_quotes

ADAPTION_URL = "https://api.prod.adaptionlabs.ai/api/v1/responses"


def request_ai(message: str) -> AIResponse:

    headers = {
        "Authorization": f"Bearer {ADAPTION_API_KEY}"
    }

    payload = {
        "model": MODEL_NAME,
        "instructions": SYSTEM_PROMPT,
        "input": message,
        "max_output_tokens": AI_MAX_OUTPUT_TOKENS
    }

    response = httpx.post(
        ADAPTION_URL,
        headers=headers,
        json=payload,
        timeout=AI_TIMEOUT
    )

    response.raise_for_status()

    data = response.json()

    if data.get("status") != "completed":
        raise ValueError("AI generation was incomplete")

    output_text = data.get("output_text")

    if not isinstance(output_text, str) or not output_text.strip():
        raise ValueError("AI returned no usable text")

    return AIResponse.model_validate_json(output_text)

def build_analysis(
    message: str,
    result: AIResponse
) -> AnalysisResponse:

    message_id = f"msg_{uuid4().hex}"

    requirements = []
    questions = []
    warnings = []
    for item in result.items:

        evidence = []
        review_reasons = []

        status = item.status
        
        if item.quote is not None:

            evidence, issues = verify_quotes(
                message=message,
                message_id=message_id,
                quotes=[item.quote]
            )

            for issue in issues:
                warnings.append(f"{item.title}: {issue}")
                
            review_reasons.extend(issues)

        if (
            status == RequirementStatus.CONFIRMED
            and not evidence
        ):

            status = RequirementStatus.UNCLEAR

            review_reasons.append(
                "Supporting quotation could not be verified."
            )

        if (
            status == RequirementStatus.EXCLUDED
            and not evidence
        ):

            status = RequirementStatus.UNCLEAR

            review_reasons.append(
            "Exclusion could not be verified."
        )
        owner = Owner(
        role=item.owner,
        assignment="suggested"
        )
        is_deliverable = (
            item.deliverable
            and status == RequirementStatus.CONFIRMED
            and bool(evidence)
        )

        requirement = Requirement(
                title=item.title,
                description=item.description,
                status=status,
                source="ai_extracted",
                evidence=evidence,
                owner=owner,
                is_deliverable=is_deliverable,
                requires_review=True,
                review_reasons=review_reasons
            )

        requirements.append(requirement)

        if item.question and item.question.strip():

            question = ClarificationQuestion(
                    question=item.question,
                    requirement_ids= [requirement.id],
                    priority="high"
                )

            questions.append(question)

    return AnalysisResponse(
    message_id=message_id,
    message=message,
    requirements=requirements,
    questions=questions,
    warnings=warnings,
    )

def analyze_live(message: str) -> AnalysisResponse:

    result = request_ai(message)

    return build_analysis(
        message=message,
        result=result
    )
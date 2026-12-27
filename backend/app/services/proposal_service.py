import json
import re
from uuid import uuid4

from fastapi import HTTPException
from pydantic import ValidationError

from app.schemas.proposal import (
    AIChange, Proposal, ProposeRequest, ProposeResponse, TargetRequirement,
)
from app.services import ai_service
from app.services.evidence_check import verify_quote
from app.services.proposal_prompts import PROPOSAL_PROMPT

MAX_CHANGES = 20
NEGATION = re.compile(r"\b(not|no|without|never|don'?t|don’t|remove|drop|skip)\b", re.IGNORECASE)


def make_aliases(requirements: list[TargetRequirement]) -> dict[str, TargetRequirement]:
    """Give each requirement a short name. The AI never sees the real IDs."""
    return {f"R{number}": item for number, item in enumerate(requirements, 1)}


def build_input(request: ProposeRequest, aliases: dict[str, TargetRequirement]) -> str:
    return json.dumps({
        "mode": request.mode,
        "question": request.question,
        "requirements": [
            {"ref": ref, "title": item.title, "description": item.description,
             "status": item.status.value}
            for ref, item in aliases.items()
        ],
        "client_message": request.message,
    }, ensure_ascii=False)


def parse_changes(output_text: str) -> tuple[list[AIChange], list[str]]:
    """Check each suggestion on its own, so one bad item does not lose the rest."""
    try:
        data = json.loads(output_text)
    except ValueError as exc:
        raise HTTPException(502, "AI returned an invalid answer. Please retry.") from exc
    if not isinstance(data, dict) or not isinstance(data.get("changes"), list):
        raise HTTPException(502, "AI returned an invalid answer. Please retry.")

    changes, warnings = [], []
    for number, raw in enumerate(data["changes"][:MAX_CHANGES], 1):
        try:
            changes.append(AIChange.model_validate(raw))
        except ValidationError:
            warnings.append(f"Suggestion {number} was malformed and has been left out.")
    if len(data["changes"]) > MAX_CHANGES:
        warnings.append(f"Only the first {MAX_CHANGES} suggestions are shown.")
    return changes, warnings


def classify(target: TargetRequirement | None, change: AIChange) -> str:
    """The code, not the AI, decides whether something conflicts with the brief."""
    if target is None:
        return "addition"
    if change.action == "already_included" and target.status != "excluded":
        return "already_included"
    reverses_exclusion = target.status == "excluded" and change.status != "excluded"
    removes_agreed = target.status == "confirmed" and change.status == "excluded"
    if reverses_exclusion or removes_agreed or change.status == "conflict":
        return "conflict"
    return "modification"


def negation_note(message: str, quote: str, start: int, status: str) -> str | None:
    if status != "confirmed":
        return None
    nearby = message[max(0, start - 30):start] + quote
    if NEGATION.search(nearby):
        return "There is a negative word in or near this quotation. Check the meaning before accepting."
    return None


def build_proposals(
    request: ProposeRequest,
    aliases: dict[str, TargetRequirement],
    changes: list[AIChange],
    warnings: list[str],
) -> ProposeResponse:
    message_id = f"msg_{uuid4().hex}"
    proposals, used = [], set()

    for change in changes:
        target = None
        if change.action != "add":
            target = aliases.get(change.ref or "")
            if target is None:
                warnings.append(f"{change.title}: referred to an unknown requirement, left out.")
                continue
            if target.id in used:
                warnings.append(f"{change.title}: a second change to the same requirement, left out.")
                continue

        evidence = verify_quote(message_id=message_id, message=request.message, quote=change.quote)
        if not evidence.verified:
            warnings.append(f"{change.title}: quotation not found exactly once in the message, left out.")
            continue

        kind = classify(target, change)
        if kind == "modification" and (
            change.title, change.description, change.status
        ) == (target.title, target.description, target.status.value):
            kind = "already_included"

        if target:
            used.add(target.id)

        proposals.append(Proposal(
            id=f"prop_{uuid4().hex}",
            kind=kind,
            requirement_id=target.id if target else None,
            title=change.title,
            description=change.description,
            status=change.status,
            evidence=evidence,
            review_note=negation_note(request.message, change.quote, evidence.start, change.status),
        ))

    return ProposeResponse(
        message_id=message_id, message=request.message,
        proposals=proposals, warnings=warnings,
    )


def propose_live(request: ProposeRequest) -> ProposeResponse:
    aliases = make_aliases(request.requirements)
    output_text = ai_service.call_model(PROPOSAL_PROMPT, build_input(request, aliases))
    changes, warnings = parse_changes(output_text)
    return build_proposals(request, aliases, changes, warnings)


def propose_mock(request: ProposeRequest) -> ProposeResponse:
    """A fixed sample for development. It is labelled and is not AI output."""
    aliases = make_aliases(request.requirements)
    quote = request.message[:2000]
    change = AIChange(
        action="modify" if aliases else "add",
        ref="R1" if aliases else None,
        title=next(iter(aliases.values())).title[:150] if aliases else "Sample addition",
        description="DEMO SAMPLE: the client sent an update about this item.",
        status="unclear",
        quote=quote,
    )
    warnings = ["Demo mode: this is a fixed sample suggestion, not AI output."]
    return build_proposals(request, aliases, [change], warnings)

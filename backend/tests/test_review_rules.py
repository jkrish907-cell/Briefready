import json
import pytest
from app.services.ai_provider import Extraction, build_draft


def draft(message, role, quote):
    item = dict(title="Review item", description="Check scope", status="confirmed",
                quotes=[quote], owner=role, assignment="explicit", deliverable=True,
                question=None, priority="high")
    return build_draft(message, Extraction.model_validate_json(json.dumps({"items": [item]})))


@pytest.mark.parametrize("quote, role, expected", [
    ("a modern website", "shared", "suggested"),
    ("Make it fast", "shared", "suggested"),
    ("We will decide together", "shared", "explicit"),
    ("contact form", "freelancer", "suggested"),
    ("Please suggest a timeline", "freelancer", "explicit"),
])
def test_assignment(quote, role, expected):
    assert draft(quote, role, quote).requirements[0].owner.assignment == expected


def test_missed_promise():
    data = draft("Build a gallery. I will provide all photographs.", "freelancer", "gallery")
    assert any("missing client commitment" in w for w in data.warnings)
    assert len(data.requirements) == 1


def test_client_promises_are_not_freelancer_deliverables():
    quote = "I’ll send the photographs."
    data = draft(quote, "client", quote)
    assert data.requirements[0].owner.assignment == "explicit"
    assert not data.requirements[0].is_deliverable
    assert not data.warnings

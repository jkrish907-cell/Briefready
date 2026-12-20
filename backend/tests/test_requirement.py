import pytest

from pydantic import ValidationError

from app.schemas.requirement import Requirement
from app.schemas.enums import (
    RequirementStatus,
    RequirementSource,
)


def test_valid_requirement(valid_requirement):

    req = Requirement(**valid_requirement)

    assert req.id == "req_001"
    assert req.title == "Booking form"
    assert req.requires_review is False
    assert req.is_deliverable is True
    assert len(req.evidence) == 1
    assert req.evidence[0].verified is True


@pytest.mark.parametrize(
    "field",
    ["id", "title", "description"]
)
def test_blank_requirement_fields(
    valid_requirement,
    field
):

    valid_requirement[field] = "    "

    with pytest.raises(
        ValidationError,
        match="Field cannot be blank"
    ):
        Requirement(**valid_requirement)

@pytest.mark.parametrize(
    "status",
    [
        RequirementStatus.EXCLUDED,
        RequirementStatus.MISSING,
    ]
)
def test_invalid_deliverable(
    valid_requirement,
    status
):

    valid_requirement.update({
        "status": status,
        "is_deliverable": True,
        "requires_review": True
    })

    with pytest.raises(
        ValidationError,
        match="Excluded or missing requirements cannot be deliverables"
    ):
        Requirement(**valid_requirement)

@pytest.mark.parametrize(
    "status",
    [
        RequirementStatus.UNCLEAR,
        RequirementStatus.MISSING,
        RequirementStatus.CONFLICT
    ]
)
def test_mandatory_review(
    valid_requirement,
    status
):

    valid_requirement.update({"status": status,
                            "requires_review": False,
                            "is_deliverable": False,})
    with pytest.raises(ValidationError, match="Unresolved requirements must require review"):
        Requirement(**valid_requirement)


def test_ai_confirmation_without_evidence(
    valid_requirement
):

    valid_requirement.update({
        "source": RequirementSource.AI_EXTRACTED,
        "status": RequirementStatus.CONFIRMED,
        "requires_review": False,
        "evidence": []
    })

    with pytest.raises(
        ValidationError,
        match="AI-confirmed requirements need verified evidence or manual review"
    ):
        Requirement(**valid_requirement)


def test_ai_confirmation_with_unverified_evidence(
    valid_requirement
):

    valid_requirement["evidence"][0]["verified"] = False

    with pytest.raises(ValidationError, match="AI-confirmed requirements need verified evidence or manual review"):
        Requirement(**valid_requirement)


def test_manual_requirement_without_evidence(
    valid_requirement
):
    valid_requirement.update({
        "source": RequirementSource.MANUAL_ADD,
        "evidence": [],
        "requires_review": False,

    })
    res = Requirement(**valid_requirement)

    assert res.source == RequirementSource.MANUAL_ADD
    assert res.evidence == []
    assert res.requires_review is False


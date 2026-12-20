"""Additional Batch 2.7.5 cases. Place beside tests/conftest.py."""
import pytest
from pydantic import ValidationError

from app.schemas.analysis import AnalysisResponse
from app.schemas.question import ClarificationQuestion
from app.schemas.requirement import Requirement


def test_review_reasons_without_review(valid_requirement):
    valid_requirement.update(
        requires_review=False, review_reasons=["Check with the client"]
    )
    with pytest.raises(ValidationError, match="Review reasons require requires_review=True"):
        Requirement(**valid_requirement)


@pytest.mark.parametrize("reasons", [[""], ["   "], ["Valid reason", "   "], ["\t"]])
def test_blank_review_reasons(valid_requirement, reasons):
    valid_requirement.update(requires_review=True, review_reasons=reasons)
    with pytest.raises(ValidationError, match="Review reasons cannot be blank"):
        Requirement(**valid_requirement)


@pytest.mark.parametrize(
    "field, value, error",
    [
        ("question", "   ", "Field cannot be blank"),
        ("id", "\t", "Field cannot be blank"),
        ("requirement_ids", [" "], "Requirement IDs cannot be blank"),
        ("requirement_ids", ["req_001", " req_001 "], "Duplicate requirement IDs"),
    ],
)
def test_question_fields(valid_question, field, value, error):
    valid_question[field] = value
    with pytest.raises(ValidationError, match=error):
        ClarificationQuestion(**valid_question)


def test_reference_order(valid_question):
    valid_question["requirement_ids"] = [" req_002 ", "req_001"]
    question = ClarificationQuestion(**valid_question)
    assert question.requirement_ids == ["req_002", "req_001"]


@pytest.mark.parametrize(
    "collection, error",
    [
        ("requirements", "Duplicate requirement IDs"),
        ("questions", "Duplicate question IDs"),
    ],
)
def test_duplicate_ids(valid_analysis, collection, error):
    items = valid_analysis[collection]
    items.append(items[0].copy())
    with pytest.raises(ValidationError, match=error):
        AnalysisResponse(**valid_analysis)


def test_unknown_reference(valid_analysis):
    # One valid reference must not hide a second, unknown reference.
    valid_analysis["questions"][0]["requirement_ids"].append("req_999")
    with pytest.raises(ValidationError, match="unknown requirements.*req_999"):
        AnalysisResponse(**valid_analysis)


def test_wrong_source_message(valid_analysis):
    valid_analysis["requirements"][0]["evidence"][0]["message_id"] = "msg_999"
    with pytest.raises(ValidationError, match="evidence from an unknown message"):
        AnalysisResponse(**valid_analysis)


def test_empty_analysis(valid_analysis):
    valid_analysis.update(requirements=[], questions=[])
    response = AnalysisResponse(**valid_analysis)
    assert response.requirements == []
    assert response.questions == []


def test_question_without_requirements(valid_analysis):
    valid_analysis["requirements"] = []
    with pytest.raises(ValidationError, match="unknown requirements"):
        AnalysisResponse(**valid_analysis)

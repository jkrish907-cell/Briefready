import json
import pytest
from app.services.evidence_check import verify_quotes
from app.services.ai_provider import build_draft, Extraction

MESSAGE = ("Build a modern website with a contact form. I will provide the images. "
           "Do not include online payments.")


@pytest.mark.parametrize("quote,start,end", [
    ("Build a modern website", 0, 22),
    ("modern", 8, 14),
    ("with a contact form", 23, 42),
    ("I will provide the images.", 44, 70),
    ("Do not include online payments.", 71, 102),
])
def test_real_example(quote, start, end):
    results, issues = verify_quotes(MESSAGE, "msg_1", [quote])
    assert not issues and len(results) == 1
    e = results[0]
    assert e.verified and (e.start, e.end) == (start, end)
    assert MESSAGE[e.start:e.end] == e.quote == quote


@pytest.mark.parametrize("text,quote", [
    ("menu and menu", "menu"), ("banana", "ana"), ("Menu", "menu"),
    ("menu", "booking"), ("hello", " "), ("", ""),
])
def test_unresolved(text, quote):
    results, issues = verify_quotes(text, "m", [quote])
    assert not results and issues


def test_duplicate_and_unicode():
    results, issues = verify_quotes("📷 café menu", "m", [" café ", " café "])
    assert not issues and len(results) == 1
    assert results[0].start == 1 and results[0].end == 7


def test_mixed_support():
    item = dict(title="Store", description="Menu with checkout", status="confirmed",
                quotes=["menu", "checkout"], owner="freelancer", assignment="suggested",
                deliverable=True, question=None, priority="medium")
    raw = Extraction.model_validate_json(json.dumps({"items": [item]}))
    draft = build_draft("Build a menu", raw)
    req = draft.requirements[0]
    assert req.status == "unclear" and not req.is_deliverable
    assert req.requires_review and req.evidence[0].quote == "menu"
    assert draft.warnings and draft.questions[0].requirement_ids == [req.id]

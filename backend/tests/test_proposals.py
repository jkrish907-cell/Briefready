import json

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.main import app
from app.routes import proposals as route
from app.schemas.proposal import ProposeRequest
from app.services import ai_service, proposal_service

MESSAGE = "Please add Razorpay payments. Do not add a blog."

REQUIREMENTS = [
    {"id": "req_pay", "title": "Online payments", "description": "No payments", "status": "excluded"},
    {"id": "req_menu", "title": "Menu", "description": "A menu page", "status": "confirmed"},
]


def change(**overrides):
    data = {"action": "modify", "ref": "R1", "title": "Online payments",
            "description": "Accept Razorpay payments", "status": "confirmed",
            "quote": "add Razorpay payments"}
    data.update(overrides)
    return data


def run(monkeypatch, changes, message=MESSAGE):
    seen = {}

    def fake_model(instructions, user_input):
        seen["input"] = user_input
        return json.dumps({"changes": changes})

    monkeypatch.setattr(ai_service, "call_model", fake_model)
    request = ProposeRequest(mode="scope", message=message, requirements=REQUIREMENTS)
    return proposal_service.propose_live(request), seen["input"]


def test_reversing_an_exclusion_is_a_conflict(monkeypatch):
    result, _ = run(monkeypatch, [change()])
    proposal = result.proposals[0]
    assert proposal.kind == "conflict"
    assert proposal.requirement_id == "req_pay"
    assert proposal.evidence.message_id == result.message_id


def test_ai_sees_aliases_not_real_ids(monkeypatch):
    _, sent = run(monkeypatch, [])
    assert "R1" in sent and "req_pay" not in sent


def test_unknown_alias_is_left_out(monkeypatch):
    result, _ = run(monkeypatch, [change(ref="R9")])
    assert result.proposals == [] and "unknown" in result.warnings[0]


@pytest.mark.parametrize("quote", ["add PayPal payments", "add"])
def test_missing_or_repeated_quote_is_left_out(monkeypatch, quote):
    result, _ = run(monkeypatch, [change(quote=quote)])
    assert result.proposals == [] and result.warnings


def test_one_bad_item_does_not_lose_the_others(monkeypatch):
    result, _ = run(monkeypatch, [{"action": "delete"}, change()])
    assert len(result.proposals) == 1 and "malformed" in result.warnings[0]


def test_addition_has_no_requirement_id(monkeypatch):
    result, _ = run(monkeypatch, [change(action="add", ref=None, title="Gallery")])
    assert result.proposals[0].kind == "addition"
    assert result.proposals[0].requirement_id is None


def test_removing_a_confirmed_item_is_a_conflict(monkeypatch):
    result, _ = run(monkeypatch, [change(
        ref="R2", title="Menu", status="excluded", quote="Do not add a blog")])
    assert result.proposals[0].kind == "conflict"


def test_negation_near_quote_is_flagged(monkeypatch):
    result, _ = run(monkeypatch, [change(action="add", ref=None, title="Blog", quote="add a blog")])
    assert result.proposals[0].review_note


def test_second_change_to_same_requirement_is_left_out(monkeypatch):
    result, _ = run(monkeypatch, [change(), change()])
    assert len(result.proposals) == 1


@pytest.mark.parametrize("output", ["not json", "[]", '{"changes": 3}'])
def test_unreadable_ai_output_is_rejected(monkeypatch, output):
    monkeypatch.setattr(ai_service, "call_model", lambda *args: output)
    request = ProposeRequest(mode="reply", message="Yes", requirements=[])
    with pytest.raises(HTTPException) as error:
        proposal_service.propose_live(request)
    assert error.value.status_code == 502


def test_demo_endpoint_is_labelled(monkeypatch):
    monkeypatch.setattr(route, "AI_PROVIDER", "mock")
    response = TestClient(app).post("/api/propose", json={
        "mode": "reply", "message": "Yes, please.", "requirements": REQUIREMENTS})
    assert response.status_code == 200
    assert "Demo mode" in response.json()["warnings"][0]


def test_blank_message_is_rejected():
    response = TestClient(app).post("/api/propose", json={
        "mode": "reply", "message": "   ", "requirements": []})
    assert response.status_code == 422

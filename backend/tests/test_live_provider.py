"""Exercise the Adaption branch offline. Replace only the outbound HTTP call."""
import json
from unittest.mock import Mock

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routes import analysis
from app.schemas.enums import RequirementStatus
from app.services import ai_service

MESSAGE = "Build a portfolio website."
ITEM = dict(title="Portfolio", description="Build a portfolio website.",
            status="confirmed", quote="portfolio website", owner="freelancer",
            deliverable=True, question=None)


def completed(**changes):
    item = {**ITEM, **changes}
    return {"status": "completed", "output_text": json.dumps({"items": [item]})}


@pytest.fixture
def run(monkeypatch):
    # Patch each name where the application reads it.
    monkeypatch.setattr(analysis, "AI_PROVIDER", "adaption")
    monkeypatch.setattr(ai_service, "ADAPTION_API_KEY", "fake")
    monkeypatch.setattr(ai_service, "MODEL_NAME", "offline")
    post = Mock()
    monkeypatch.setattr(ai_service.httpx, "post", post)

    def send(status=200, body=None):
        if status == "timeout":
            post.side_effect = httpx.ReadTimeout("offline timeout")
        else:
            request = httpx.Request("POST", ai_service.ADAPTION_URL)
            post.return_value = httpx.Response(status, json=body, request=request)
        with TestClient(app) as client:
            result = client.post("/api/analyze", json={"message": MESSAGE})
        if not ai_service.ADAPTION_API_KEY:
            post.assert_not_called()
        else:
            post.assert_called_once()
            payload = post.call_args.kwargs["json"]
            assert payload["input"] == MESSAGE
            assert payload["store"] is False
        return result

    return send


def test_live_adaption(run):
    r = run(body=completed())
    assert r.status_code == 200, r.text
    assert len(r.json()["requirements"]) == 1
    req = r.json()["requirements"][0]
    assert req["requires_review"] and req["is_deliverable"]
    e = req["evidence"][0]
    assert e["verified"] and MESSAGE[e["start"]:e["end"]] == e["quote"]


def test_adaption_nested(run):
    part = dict(type="output_text", text=completed()["output_text"])
    r = run(body=dict(status="completed", output=[dict(type="message", content=[part])]))
    assert r.status_code == 200 and len(r.json()["requirements"]) == 1


@pytest.mark.parametrize("quote", ["payment", "i"])
def test_unsupported(run, quote):
    # "i" occurs more than once, so its location is ambiguous.
    r = run(body=completed(quote=quote))
    assert r.status_code == 200, r.text
    data = r.json()
    assert len(data["requirements"]) == 1
    req = data["requirements"][0]
    assert req["status"] == "unclear" and not req["is_deliverable"]
    assert not req["evidence"] and data["warnings"]
    assert data["questions"][0]["requirement_ids"] == [req["id"]]


@pytest.mark.parametrize("code, expected", [(401,503), (429,429), (500,502), ("timeout",504)])
def test_errors(run, code, expected):
    assert run(code).status_code == expected


@pytest.mark.parametrize("body", [
    {"status":"incomplete"}, {"status":"completed", "output_text":"bad"},
    completed(verified=True), completed(title=" "), completed(quote=None),
])
def test_invalid(run, body):
    assert run(body=body).status_code == 502


def test_missing_key(run, monkeypatch):
    monkeypatch.setattr(ai_service, "ADAPTION_API_KEY", "")
    assert run().status_code == 503


@pytest.mark.parametrize("status, priority", [
    ("conflict", "high"), ("missing", "high"), ("unclear", "medium"), ("confirmed", "low"),
])
def test_question_priority_follows_status(status, priority):
    assert ai_service.question_priority(RequirementStatus(status)) == priority

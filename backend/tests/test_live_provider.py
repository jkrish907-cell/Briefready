"""Offline tests. Never use a real key or a paid API call."""
import json
import httpx
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services import ai_provider

MESSAGE = "Build a portfolio website."
ITEM = dict(title="Portfolio", description="Build a portfolio website.",
            status="confirmed", quotes=["portfolio website"], owner="freelancer",
            assignment="suggested", deliverable=True, question=None, priority="medium")


@pytest.fixture
def run(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "adaption")
    monkeypatch.setenv("MODEL_NAME", "offline")
    for name in ("OPENAI_API_KEY", "ADAPTION_API_KEY"):
        monkeypatch.setenv(name, "fake")
    def send(status=200, body=None):
        def fake(url, **params):
            assert params["json"]["store"] is False
            if status == "timeout":
                raise httpx.ReadTimeout("test")
            return httpx.Response(status, json=body)
        monkeypatch.setattr(ai_provider.httpx, "post", fake)
        with TestClient(app) as client:
            return client.post("/api/analyze", json={"message": MESSAGE})
    return send


def completed(item):
    return dict(status="completed", output_text=json.dumps({"items": [item]}))


def test_live_adaption(run):
    r = run(body=completed(ITEM))
    assert r.status_code == 200
    req = r.json()["requirements"][0]
    assert req["requires_review"] and req["is_deliverable"]
    e = req["evidence"][0]
    assert MESSAGE[e["start"]:e["end"]] == e["quote"]


def test_openai_nested(run, monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "openai")
    part = dict(type="output_text", text=completed(ITEM)["output_text"])
    r = run(body=dict(status="completed", output=[dict(type="message", content=[part])]))
    assert r.status_code == 200 and len(r.json()["requirements"]) == 1


@pytest.mark.parametrize("quotes", [[], ["payment"], ["i"]])
def test_unsupported(run, quotes):
    data = run(body=completed(dict(ITEM, quotes=quotes))).json()
    req = data["requirements"][0]
    assert req["status"] == "unclear" and not req["is_deliverable"]
    assert data["questions"][0]["requirement_ids"] == [req["id"]]


@pytest.mark.parametrize("code, expected", [(401,503), (429,429), (500,503), ("timeout",504)])
def test_errors(run, code, expected):
    assert run(code).status_code == expected


@pytest.mark.parametrize("body", [
    {"status":"incomplete"}, {"status":"completed", "output_text":"bad"},
    completed(dict(ITEM, verified=True)), completed(dict(ITEM, title=" ")),
])
def test_invalid(run, body):
    assert run(body=body).status_code == 502


def test_missing_key(run, monkeypatch):
    monkeypatch.delenv("ADAPTION_API_KEY")
    assert run().status_code == 503

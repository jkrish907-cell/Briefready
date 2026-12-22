import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.mock_provider import BOOKING, CAFE, EXCLUSION


@pytest.fixture
def client(monkeypatch):

    monkeypatch.setattr(
        "app.routes.analysis.AI_PROVIDER",
        "mock"
    )

    with TestClient(app) as session:
        yield session


def test_swagger(client):
    body = client.get("/openapi.json").json()["paths"]["/api/analyze"]["post"]["requestBody"]
    assert len(body["content"]["application/json"]["examples"]) == 3


@pytest.mark.parametrize("message", [CAFE, CAFE.replace("’", "'"), CAFE.upper()])
def test_cafe(client, message):
    response = client.post("/api/analyze", json={"message": message})
    assert response.status_code == 200
    data = response.json()
    assert data["message"] == message
    items = data["requirements"]
    assert len(items) == 7
    assert sum(r["is_deliverable"] for r in items) == 3
    assert sum(r["status"] == "confirmed" for r in items) == 4
    assert len(data["questions"]) == 3
    assert "Mock" in data["warnings"][0]
    for item in items:
        for e in item["evidence"]:
            assert e["message_id"] == data["message_id"]
            assert e["quote"] == message[e["start"]:e["end"]]


def test_booking(client):
    data = client.post("/api/analyze", json={"message": BOOKING}).json()
    form, decision = data["requirements"]
    assert form["is_deliverable"] and decision["status"] == "missing"
    assert not decision["evidence"]
    assert data["questions"][0]["requirement_ids"] == [decision["id"]]


def test_exclusion(client):
    gallery = client.post("/api/analyze", json={"message": EXCLUSION}).json()["requirements"][1]
    assert gallery["status"] == "excluded" and not gallery["is_deliverable"]


def test_unknown_input(client):
    data = client.post("/api/analyze", json={"message": CAFE + " Cancel everything."}).json()
    assert data["requirements"] == [] and "Unsupported" in data["warnings"][-1]


@pytest.mark.parametrize("payload", [{}, {"message": " "}, {"message": "x"*10001},
                                     {"message": BOOKING, "provider": "mock"}])
def test_invalid_request(client, payload):
    assert client.post("/api/analyze", json=payload).status_code == 422


def test_unavailable_provider(client, monkeypatch):

    monkeypatch.setattr(
        "app.routes.analysis.AI_PROVIDER",
        "unknown"
    )

    response = client.post(
        "/api/analyze",
        json={"message": BOOKING}
    )

    assert response.status_code == 503

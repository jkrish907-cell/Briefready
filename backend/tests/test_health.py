import os

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "briefready-api"}


def test_frontend_origin():
    origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    response = client.get("/health", headers={"Origin": origin})
    assert response.headers["access-control-allow-origin"] == origin


def test_unrelated_origin():
    response = client.get("/health", headers={"Origin": "https://other.invalid"})
    assert "access-control-allow-origin" not in response.headers

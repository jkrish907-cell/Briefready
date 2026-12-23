from unittest.mock import patch

import httpx
import pytest

from fastapi import HTTPException

from app.services.ai_service import request_ai

@pytest.fixture(autouse=True)
def mock_api_key(monkeypatch):

    monkeypatch.setattr(
        "app.services.ai_service.ADAPTION_API_KEY",
        "test-api-key"
    )

def make_response(status_code: int, data: dict):

    return httpx.Response(
        status_code=status_code,
        json=data,
        request=httpx.Request(
            "POST",
            "https://example.com"
        )
    )

def test_ai_timeout():

    with patch(
        "app.services.ai_service.httpx.post",
        side_effect=httpx.ReadTimeout("Timed out")
    ):

        with pytest.raises(HTTPException) as exc:

            request_ai("Build a website")

        assert exc.value.status_code == 504
        assert "timed out" in exc.value.detail.lower()
        
        
def test_empty_ai_output():

    response = make_response(
        200,
        {
            "status": "completed",
            "output_text": ""
        }
    )

    with patch(
        "app.services.ai_service.httpx.post",
        return_value=response
    ):

        with pytest.raises(HTTPException) as exc:

            request_ai("Build a website")

        assert exc.value.status_code == 502
        assert "empty" in exc.value.detail.lower()
        
        
def test_connection_error():
    with patch("app.services.ai_service.httpx.post", side_effect=httpx.ConnectError("Connection failed")):
        
        with pytest.raises(HTTPException) as exc:
            request_ai("Build a website")
        
        assert exc.value.status_code == 503
        assert "connect" in exc.value.detail.lower()
    
    
def test_rate_limit():
    response = make_response(429, {})
    with patch("app.services.ai_service.httpx.post",return_value= response):
        
        with pytest.raises(HTTPException) as exc:
            request_ai("Build a website")
        
        assert exc.value.status_code == 429
        assert "too many requests" in exc.value.detail.lower()

def test_incomplete_generation():
    response = make_response(
        200,
        {
            "status": "incomplete"
        }
    )
    with patch("app.services.ai_service.httpx.post",return_value= response):
        
        with pytest.raises(HTTPException) as exc:
            request_ai("Build a website")
        
        assert exc.value.status_code == 502
        assert "incomplete" in exc.value.detail.lower()
        
def test_invalid_ai_schema():
    response = make_response(
        200,
        {
            "status": "completed",
            "output_text": '{"items": [{"title": "Website"}]}'
        }
    )
    with patch("app.services.ai_service.httpx.post",return_value= response):
        
        with pytest.raises(HTTPException) as exc:
            request_ai("Build a website")
        
        assert exc.value.status_code == 502
        assert "invalid brief" in exc.value.detail.lower()
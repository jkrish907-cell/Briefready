import pytest


@pytest.fixture
def valid_owner():

    return {
        "role": "freelancer",
        "assignment": "suggested"
    }

@pytest.fixture
def valid_evidence():

    return {
        "message_id": "msg_001",
        "quote": "booking form",
        "start": 8,
        "end": 20,
        "verified": True
    }

@pytest.fixture
def valid_requirement(valid_owner, valid_evidence):

    return {
        "id": "req_001",
        "title": "Booking form",
        "description": "Include a booking form.",
        "status": "confirmed",
        "source": "ai_extracted",
        "owner": valid_owner,
        "evidence": [valid_evidence],
        "is_deliverable": True,
        "requires_review": False,
        "review_reasons": []
    }

@pytest.fixture
def valid_question():

    return {
        "id": "q_001",
        "question": "Should the form email booking requests or confirm reservations?",
        "requirement_ids": ["req_001"],
        "priority": "high",
        "resolved": False,
    }

@pytest.fixture
def valid_analysis(valid_requirement, valid_question):

    return {
        "analysis_id": "analysis_001",
        "message_id": "msg_001",
        "message": "Build a booking form.",
        "requirements": [valid_requirement],
        "questions": [valid_question],
        "warnings": []
    }
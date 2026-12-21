import pytest

from app.services.evidence_check import (
    verify_quote,
    verify_quotes
)

def test_valid_quote():

    message = "Build a booking form"
    quote = "booking form"

    evidence = verify_quote(
        "msg_001",
        message,
        quote
    )

    assert evidence.verified is True
    assert evidence.start == 8
    assert evidence.end == 20
    assert evidence.quote == quote

def test_missing_quote():

    message = "Build a booking form"

    evidence = verify_quote(
        "msg_001",
        message,
        "payment gateway"
    )

    assert evidence.verified is False
    assert evidence.start is None
    assert evidence.end is None



def test_blank_quote():

    with pytest.raises(ValueError):

        verify_quote(
            "msg_001",
            "Build a website",
            "   "
        )

@pytest.mark.parametrize(
    "message,quote,expected",
    [
        ("Build a website", "website", True),
        ("Build a website", "payment", False),
        ("form and form", "form", False),
        ("Build a website", "Build", True),
        ("Build a website", "Website", False),
    ]
)
def test_quote_verification(message, quote, expected):

    evidence = verify_quote(
        "msg_001",
        message,
        quote
    )

    assert evidence.verified is expected

def test_multiple_quotes():

    message = "Build a modern website"

    quotes = [
        "modern",
        "website",
        "payment",
        "website",
        "   "
    ]

    evidence, warnings = verify_quotes(
        message,
        "msg_001",
        quotes
    )

    assert len(evidence) == 2
    assert len(warnings) == 2

    assert evidence[0].quote == "modern"
    assert evidence[1].quote == "website"

def test_repeated_quote():
    message = "form and form"
    quote = "form"

    evidence = verify_quote(message_id="msg_001", message=message, quote=quote)

    assert evidence.verified is False
    assert evidence.start is None
    assert evidence.end is None

def test_empty_quotes():
    message = "Build a website"
    quotes = []

    evidence, warnings = verify_quotes(message=message, message_id="msg_001",quotes=quotes)

    assert evidence == []
    assert warnings == []

def test_overlapping_quote():
    message = "banana"
    quote = "ana"

    evidence = verify_quote(message_id="msg_001", message=message, quote=quote)

    assert evidence.verified is False
    assert evidence.start is None
    assert evidence.end is None
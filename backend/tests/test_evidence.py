import pytest

from pydantic import ValidationError

from app.schemas.evidence import Evidence

def test_valid_unverified_evidence():

    message_id = "msg_001"
    quote = "booking form"

    evidence = Evidence(
        message_id=message_id,
        quote=quote
    )

    assert evidence.message_id == message_id
    assert evidence.quote == quote
    assert evidence.start is None
    assert evidence.end is None
    assert evidence.verified is False


@pytest.mark.parametrize(
    "quote, start, end",
    [
        ("Build", 0, 5),
        ("website", 8, 15),
        ("booking form", 23, 35),
        ("menu", 10, 14)
    ]
)
def test_valid_verified_evidence(quote, start, end):

    evidence = Evidence(
        message_id="msg_001",
        quote=quote,
        start=start,
        end=end,
        verified=True
    )


    assert evidence.quote == quote
    assert evidence.start == start
    assert evidence.end == end
    assert evidence.verified is True
    assert evidence.end - evidence.start == len(evidence.quote)

def test_zero_start_position():
    message_id="msg_001"
    quote="Build"
    start=0
    end=5

    evidence = Evidence(message_id=message_id, quote=quote, start=start,end=end,verified=True)

    assert evidence.start == start
    assert evidence.end == end
    assert evidence.verified is True

def test_preserve_quote_whitespace():

    # Arrange
    quote = " booking form "

    # Act
    evidence = Evidence(
        message_id="msg_001",
        quote=quote
    )

    # Assert
    assert evidence.quote == quote
    assert evidence.quote.startswith(" ")
    assert evidence.quote.endswith(" ")
    assert len(evidence.quote) == 14


@pytest.mark.parametrize(
    "start, end",
    [
        (-1,11),
       (-5,7),
       (10,-2),
       (-10,-5)
    ]
)
def test_negative_positions(start, end):

    with pytest.raises(
        ValidationError,
        match="Input should be greater than or equal to 0"):
        Evidence(
            message_id="msg_001",
            quote="booking form",
            start=start,
            end=end
        )


@pytest.mark.parametrize(
    "start, end, expected_error",
    [
        (50, 20, "End must be greater than start"),
        (10, 10, "End must be greater than start"),
        (10, 15, "Quotation length does not match evidence positions"),
        (0, 20, "Quotation length does not match evidence positions"),
    ],
    ids=[
        "reversed-positions",
        "equal-positions",
        "short-quotation-range",
        "long-quotation-range",
    ]
)
def test_invalid_positions(start, end, expected_error):

    with pytest.raises(
        ValidationError,
        match=expected_error
    ):

        Evidence(
            message_id="msg_001",
            quote="booking form",
            start=start,
            end=end
        )



def test_verified_without_positions():
    with pytest.raises(ValidationError,match="Verified evidence requires valid positions"):
        Evidence(
            message_id="msg_001",
            quote="booking form",
            verified=True
        )
@pytest.mark.parametrize(
    "quote",
    [
        " ","  ","\t", "\n", "\t\n"
    ]
)
def test_blank_quote(quote):
    with pytest.raises(ValidationError,match="Field cannot be blank"):
        Evidence(
            message_id="msg_001",
            quote=quote
        )

@pytest.mark.parametrize(
    "start, end",
    [
        (23, None),
        (None, 35),
    ],
    ids=[
        "missing-end",
        "missing-start",
    ]
)
def test_missing_position(start, end):

    with pytest.raises(
        ValidationError,
        match="Start and end must be provided together"
    ):

        Evidence(
            message_id="msg_001",
            quote="booking form",
            start=start,
            end=end
        )
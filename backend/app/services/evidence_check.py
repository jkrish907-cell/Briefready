from app.schemas.evidence import Evidence


def verify_quote(message_id: str, message: str, quote: str) -> Evidence:

    search_position = 0
    count = 0
    first_position = None
    if not quote.strip():
        raise ValueError("Quote cannot be empty")

    while search_position < len(message):

        index = message.find(quote, search_position)

        if index == -1:
            break

        count+=1

        if count ==1:
            first_position = index

        if count == 2:
            break

        search_position = index +1

        

    if count == 1 and first_position is not None:

        end = first_position + len(quote)

        return Evidence(message_id=message_id,
                quote=quote,
                start=first_position,
                end=end,
                verified=True)

    return Evidence(
        message_id=message_id,
        quote=quote,
        start=None,
        end=None,
        verified=False
    )


def verify_quotes(
    message: str,
    message_id: str,
    quotes: list[str]
) -> tuple[list[Evidence], list[str]]:

    evidence_list = []
    warnings = []

    for index, quote in enumerate(dict.fromkeys(quotes), 1):

        if not quote.strip():
            warnings.append(f"Quote {index} is blank.")
            continue

        evidence = verify_quote(
            message_id=message_id,
            message=message,
            quote=quote
        )

        if evidence.verified:
            evidence_list.append(evidence)
        else:
            warnings.append(
                f"Quote {index} could not be verified."
            )

    return evidence_list, warnings
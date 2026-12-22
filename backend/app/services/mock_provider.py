from uuid import uuid4

from app.schemas.analysis import AnalysisResponse
from app.schemas.requirement import Requirement
from app.schemas.question import ClarificationQuestion
from app.schemas.ownership import Owner
from app.services.evidence_check import verify_quotes
from app.schemas.ai_response import AIResponse, AIItem
from app.services.ai_service import build_analysis


BOOKING = "Build a booking form."

EXCLUSION = "Build a website. Do not add a gallery."

CAFE = (
    "Build a modern café website with a menu "
    "and a booking form ASAP. "
    "I’ll send the photos. Please suggest a timeline."
)

def cafe_item(
    title: str,
    status: str,
    quote: str | None,
    owner: str,
    deliverable: bool,
    question: str | None = None
) -> AIItem:

    return AIItem(
        title=title,
        description=title,
        status=status,
        quote=quote,
        owner=owner,
        deliverable=deliverable,
        question=question
    )


def analyze_mock(message: str) -> AnalysisResponse:

    message_id = f"msg_{uuid4().hex}"

    requirements = []
    questions = []

    warnings = [
        "Mock analysis. No AI was called. AI source labels are simulated."
    ]
    
    normalized_message = message.lower().replace("’", "'")

    normalized_cafe = CAFE.lower().replace("’", "'")
    
    if message == BOOKING:
        
        evidence, issues = verify_quotes(
            message=message,
            message_id=message_id,
            quotes=["booking form"]
        )

        warnings.extend(issues)

        booking = Requirement(
            title="Booking form",
            description="Build a booking form.",
            status="confirmed",
            source="ai_extracted",
            evidence=evidence,
            owner=Owner(
                role="freelancer",
                assignment="suggested"
            ),
            is_deliverable=True,
            requires_review=False
        )

        requirements.append(booking)

        behaviour = Requirement(
            title="Booking behaviour",
            description="The booking process is unspecified.",
            status="missing",
            source="ai_extracted",
            evidence=[],
            owner=Owner(
                role="client",
                assignment="suggested"
            ),
            is_deliverable=False,
            requires_review=True,
            review_reasons=[
                "Booking behaviour needs client clarification."
            ]
        )

        requirements.append(behaviour)
        
        question = ClarificationQuestion(
            question=(
                "Should the booking form send an enquiry "
                "or immediately confirm a reservation?"
            ),
            requirement_ids=[behaviour.id],
            priority="high"
        )

        questions.append(question)

    elif message == EXCLUSION:

        website_evidence, website_issues = verify_quotes(
            message=message,
            message_id=message_id,
            quotes=["Build a website"]
        )

        gallery_evidence, gallery_issues = verify_quotes(
            message=message,
            message_id=message_id,
            quotes=["Do not add a gallery"]
        )

        warnings.extend(website_issues)
        warnings.extend(gallery_issues)

        website = Requirement(
            title="Build a website",
            description="Build a website",
            status="confirmed",
            source="ai_extracted",
            evidence=website_evidence,
            owner=Owner(
                role="freelancer",
                assignment="suggested"
            ),
            is_deliverable=True,
            requires_review=False
        )

        requirements.append(website)

        gallery = Requirement(
            title="Do not add a gallery",
            description="Do not add a gallery.",
            status="excluded",
            source="ai_extracted",
            evidence=gallery_evidence,
            owner=Owner(
                role="freelancer",
                assignment="suggested"
            ),
            is_deliverable=False,
            requires_review=False,
            review_reasons=[]
        )

        requirements.append(gallery)        

    elif normalized_message == normalized_cafe:

        def original_quote(phrase: str) -> str:

            start = normalized_message.index(
                phrase.lower().replace("’", "'")
            )

            end = start + len(phrase)

            return message[start:end]

        items = [

            cafe_item(
                "Cafe website and menu",
                "confirmed",
                original_quote("café website with a menu"),
                "freelancer",
                True
            ),

            cafe_item(
                "Booking form",
                "confirmed",
                original_quote("booking form"),
                "freelancer",
                True
            ),

            cafe_item(
                "Booking behaviour",
                "missing",
                None,
                "client",
                False,
                "Should bookings be enquiries or confirmed reservations?"
            ),

            cafe_item(
                "Supply photographs",
                "confirmed",
                original_quote("I’ll send the photos"),
                "client",
                False
            ),

            cafe_item(
                "Propose timeline",
                "confirmed",
                original_quote("Please suggest a timeline"),
                "freelancer",
                True
            ),

            cafe_item(
                "Visual style",
                "unclear",
                original_quote("modern"),
                "client",
                False,
                "Can you share a design reference?"
            ),

            cafe_item(
                "Launch deadline",
                "unclear",
                original_quote("ASAP"),
                "client",
                False,
                "What is your exact launch deadline?"
            )
        ]

        result = AIResponse(items=items)

        analysis = build_analysis(
            message=message,
            result=result
        )

        analysis.warnings.insert(
            0,
            "Mock analysis. No AI was called. AI source labels are simulated."
        )

        return analysis        
    else:
        warnings.append(
            "Unsupported mock input. Try: Build a booking form."
        )
    return AnalysisResponse(
        message_id=message_id,
        message=message,
        requirements=requirements,
        questions=questions,
        warnings=warnings
    )
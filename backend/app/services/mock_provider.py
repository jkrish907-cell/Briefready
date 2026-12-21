from uuid import uuid4

from app.schemas.analysis import AnalysisResponse
from app.schemas.requirement import Requirement
from app.schemas.question import ClarificationQuestion
from app.schemas.ownership import Owner

from app.services.evidence_check import verify_quotes

def analyze_mock(message: str) -> AnalysisResponse:

    message_id = f"msg_{uuid4().hex}"

    requirements = []
    questions = []

    warnings = [
        "Mock analysis. No AI was called. AI source labels are simulated."
    ]
    if message == "Build a booking form.":
        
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

    elif message == "Build a website. Do not add a gallery.":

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
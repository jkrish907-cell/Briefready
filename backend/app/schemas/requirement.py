from typing import Self
from uuid import uuid4

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.schemas.enums import (
    RequirementStatus,
    RequirementSource,
)
from app.schemas.evidence import Evidence
from app.schemas.ownership import Owner

def generate_requirement_id() -> str:
    return f"req_{uuid4().hex}"


class Requirement(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(
        default_factory=generate_requirement_id,
        min_length=1
    )
    title: str = Field(min_length=1, max_length=150)
    description: str = Field(min_length=1, max_length=2000)
    status: RequirementStatus
    source: RequirementSource
    evidence: list[Evidence] = Field(default_factory=list)
    owner: Owner
    is_deliverable: bool = False
    requires_review: bool = True
    review_reasons: list[str] = Field(default_factory=list)

    @field_validator("id", "title", "description")
    @classmethod
    def validate_non_blank(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Field cannot be blank")

        return value
    @field_validator("review_reasons")
    @classmethod
    def validate_review_reasons(
        cls,
        value: list[str]
    ) -> list[str]:

        cleaned = [reason.strip() for reason in value]

        if not all(cleaned):
            raise ValueError("Review reasons cannot be blank")

        return cleaned
    @model_validator(mode="after")
    def validate_deliverable(self) -> Self:

        if self.status in {
            RequirementStatus.EXCLUDED,
            RequirementStatus.MISSING,
        } and self.is_deliverable:

            raise ValueError(
                "Excluded or missing requirements "
                "cannot be deliverables"
            )

        return self

    @model_validator(mode="after")
    def validate_review_status(self) -> Self:

        mandatory_review = {
            RequirementStatus.UNCLEAR,
            RequirementStatus.MISSING,
            RequirementStatus.CONFLICT,
        }

        if self.status in mandatory_review and not self.requires_review:
            raise ValueError(
                "Unresolved requirements must require review"
            )

        if self.review_reasons and not self.requires_review:
            raise ValueError(
                "Review reasons require requires_review=True"
            )

        return self

    @model_validator(mode="after")
    def validate_ai_confirmation(self) -> Self:

        if (
            self.source == RequirementSource.AI_EXTRACTED
            and self.status == RequirementStatus.CONFIRMED
            and not self.requires_review
        ):

            has_verified_evidence = any(
                item.verified for item in self.evidence
            )

            if not has_verified_evidence:
                raise ValueError(
                    "AI-confirmed requirements need "
                    "verified evidence or manual review"
                )

        return self
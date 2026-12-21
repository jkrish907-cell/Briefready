from typing import Self

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictBool,
    model_validator
)

from app.schemas.enums import (
    RequirementStatus,
    OwnerRole
)



class AIItem(BaseModel):

    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=150)

    description: str = Field(
        min_length=1,
        max_length=2000
    )

    status: RequirementStatus

    quote: str | None

    owner: OwnerRole

    deliverable: StrictBool

    question: str | None

    @model_validator(mode="after")
    def validate_ai_item(self) -> Self:

        if (
            self.status == RequirementStatus.MISSING
            and self.quote is not None
        ):
            raise ValueError(
                "Missing requirements cannot have quotations"
            )

        if (
            self.deliverable
            and self.status != RequirementStatus.CONFIRMED
        ):
            self.deliverable = False
        if self.status in {
            RequirementStatus.CONFIRMED,
            RequirementStatus.UNCLEAR,
            RequirementStatus.EXCLUDED
        }:
            if not self.quote or not self.quote.strip():
                raise ValueError(
                    f"Quote cannot be empty for {self.status.value} requirements"
                )
        if self.status in {
            RequirementStatus.MISSING,
            RequirementStatus.UNCLEAR,
            RequirementStatus.CONFLICT
        }:
            if not self.question or not self.question.strip():
                raise ValueError(
                    f"A question is mandatory for {self.status.value} requirements."
                )
        return self

class AIResponse(BaseModel):

    model_config = ConfigDict(extra="forbid")

    items: list[AIItem] = Field(max_length=50)
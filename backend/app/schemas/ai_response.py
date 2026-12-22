from pydantic import BaseModel, ConfigDict, Field, StrictBool, model_validator
from app.schemas.enums import RequirementStatus, OwnerRole

class AIItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=150, pattern=r"\S")
    description: str = Field(min_length=1, max_length=2000, pattern=r"\S")
    status: RequirementStatus
    quote: str | None
    owner: OwnerRole
    deliverable: StrictBool
    question: str | None = Field(max_length=500)

    @model_validator(mode="after")
    def validate_ai_item(self):
        if self.status == "missing" and self.quote is not None:
            raise ValueError("Missing decisions cannot have quotes")
        if self.status != "confirmed":
            self.deliverable = False
        if self.status in {"confirmed","unclear","excluded"} and not (self.quote or "").strip():
            raise ValueError("Supporting quote required")
        if self.status in {"missing","unclear","conflict"} and not (self.question or "").strip():
            raise ValueError("Clarification question required")
        return self

class AIResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    items: list[AIItem] = Field(max_length=50)

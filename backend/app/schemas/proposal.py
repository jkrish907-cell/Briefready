from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.enums import RequirementStatus
from app.schemas.evidence import Evidence

# A proposal always rests on a quotation, so "missing" is not allowed.
ProposedStatus = Literal["confirmed", "unclear", "conflict", "excluded"]


class TargetRequirement(BaseModel):
    """A requirement from the user's current or agreed brief."""
    model_config = ConfigDict(extra="forbid")
    id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=500)
    description: str = Field(max_length=5000)
    status: RequirementStatus


class ProposeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    mode: Literal["reply", "scope"]
    message: str = Field(min_length=1, max_length=10000)
    question: str = Field(default="", max_length=1000)
    requirements: list[TargetRequirement] = Field(max_length=100)


class AIChange(BaseModel):
    """One suggestion exactly as the AI returns it. Untrusted."""
    model_config = ConfigDict(extra="forbid")
    action: Literal["modify", "add", "already_included"]
    ref: str | None
    title: str = Field(min_length=1, max_length=150, pattern=r"\S")
    description: str = Field(min_length=1, max_length=2000, pattern=r"\S")
    status: ProposedStatus
    quote: str = Field(min_length=1, max_length=2000, pattern=r"\S")


class Proposal(BaseModel):
    id: str
    kind: Literal["addition", "modification", "conflict", "already_included"]
    requirement_id: str | None
    title: str
    description: str
    status: ProposedStatus
    evidence: Evidence
    review_note: str | None


class ProposeResponse(BaseModel):
    message_id: str
    message: str
    proposals: list[Proposal]
    warnings: list[str]

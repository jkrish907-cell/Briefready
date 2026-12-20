from typing import Self
from uuid import uuid4

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)

from app.schemas.requirement import Requirement
from app.schemas.question import ClarificationQuestion

class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    message: str = Field(min_length=1, max_length=10000)


def generate_analysis_id() -> str:
    return f"analysis_{uuid4().hex}"


class AnalysisResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    analysis_id: str = Field(default_factory=generate_analysis_id, min_length=1)
    message_id: str = Field(min_length=1)
    message: str = Field(min_length=1, max_length=10000)
    requirements: list[Requirement]
    questions: list[ClarificationQuestion] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_unique_requirement_ids(self) -> Self:

        requirement_ids = [
            req.id for req in self.requirements
        ]

        if len(requirement_ids) != len(set(requirement_ids)):
            raise ValueError("Duplicate requirement IDs detected")

        return self
    @model_validator(mode="after")
    def validate_unique_question_ids(self) -> Self:

        question_ids = [question.id for question in self.questions]

        if len(question_ids) != len(set(question_ids)):
            raise ValueError("Duplicate question IDs detected")
        return self

    @model_validator(mode="after")
    def validate_question_references(self) -> Self:

        existing_ids = {
            req.id for req in self.requirements
        }

        for question in self.questions:

            referenced_ids = set(
                question.requirement_ids
            )

            invalid_ids = referenced_ids - existing_ids

            if invalid_ids:
                raise ValueError(
                    f"Question {question.id} references "
                    f"unknown requirements: {sorted(invalid_ids)}"
                )

        return self

    @model_validator(mode="after")
    def validate_evidence_message_ids(self) -> Self:

        for requirement in self.requirements:

            for evidence in requirement.evidence:

                if self.message_id != evidence.message_id:
                    raise ValueError(f"Requirement {requirement.id} contains evidence from an unknown message")

                # Raise ValueError if they differ

        return self
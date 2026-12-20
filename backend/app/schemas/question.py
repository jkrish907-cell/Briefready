from uuid import uuid4

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)

from app.schemas.enums import Priority

def generate_question_id() -> str:
    return f"q_{uuid4().hex}"



class ClarificationQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(default_factory=generate_question_id, min_length=1)
    question: str = Field(min_length=1, max_length=500)
    requirement_ids: list[str] = Field(min_length=1)
    priority: Priority
    resolved: bool = False

    @field_validator("question", "id")
    @classmethod
    def validate_non_blank(cls, value: str) -> str:

        value = value.strip()
        if not value:
            raise ValueError("Field cannot be blank.")
        return value

    
    @field_validator("requirement_ids")
    @classmethod
    def validate_requirement_ids(cls,value: list[str]) -> list[str]:

        cleaned_ids = [item.strip() for item in value]

        if not all(cleaned_ids):
            raise ValueError("Requirement IDs cannot be blank")

        if len(cleaned_ids) != len(set(cleaned_ids)):
            raise ValueError("Duplicate requirement IDs are not allowed")

    # Step 4: Return cleaned list
        return cleaned_ids

from typing import Self

from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    field_validator,
    model_validator,
)

class Evidence(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message_id: str = Field(min_length=1)
    quote: str = Field(min_length=1)
    start: int | None = Field(default=None, ge=0)
    end: int | None = Field(default=None, ge=0)
    verified: bool = False

    @field_validator("quote", "message_id")
    @classmethod
    def validate_non_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Field cannot be blank")
    
        return value



    @model_validator(mode="after")
    def validate_positions(self) -> Self:

        if (self.start is None) != (self.end is None):
            raise ValueError(
                "Start and end must be provided together"
            )

        if self.start is not None and self.end is not None:

            if self.end <= self.start:
                raise ValueError(
                    "End must be greater than start"
                )

            if (self.end - self.start) != len(self.quote):
                raise ValueError("Quotation length does not match evidence positions")

        if (self.verified == True) and self.start is None:
            raise ValueError("Verified evidence requires valid positions")

        return self
         
    

    
  
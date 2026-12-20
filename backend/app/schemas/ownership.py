from pydantic import BaseModel, ConfigDict

from app.schemas.enums import OwnerRole, AssignmentType


class Owner(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: OwnerRole
    assignment: AssignmentType
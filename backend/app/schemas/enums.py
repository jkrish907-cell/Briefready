from enum import Enum


class RequirementStatus(str, Enum):
    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    MISSING = "missing"
    CONFLICT = "conflict"
    EXCLUDED = "excluded"


class OwnerRole(str, Enum):
    CLIENT = "client"
    FREELANCER = "freelancer"
    SHARED = "shared"
    UNASSIGNED = "unassigned"


class AssignmentType(str, Enum):
    EXPLICIT = "explicit"
    SUGGESTED = "suggested"
    MANUAL = "manual"


class RequirementSource(str, Enum):
    AI_EXTRACTED = "ai_extracted"
    MANUAL_ADD = "manual_add"
    MANUAL_EDIT = "manual_edit"


class Priority(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"

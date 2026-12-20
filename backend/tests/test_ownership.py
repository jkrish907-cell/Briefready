from app.schemas.ownership import Owner
from app.schemas.enums import OwnerRole, AssignmentType


def test_valid_owner(valid_owner):

    owner = Owner(**valid_owner)

    assert owner.role == OwnerRole.FREELANCER
    assert owner.assignment == AssignmentType.SUGGESTED
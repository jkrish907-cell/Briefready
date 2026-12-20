from app.schemas.question import ClarificationQuestion
from app.schemas.enums import Priority

def test_valid_question(valid_question):

    question = ClarificationQuestion(**valid_question)

    assert question.id == "q_001"
    assert question.priority is Priority.HIGH
    assert question.resolved is False
    assert question.requirement_ids == ["req_001"]


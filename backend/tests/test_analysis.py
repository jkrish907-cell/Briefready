from app.schemas.analysis import AnalysisResponse


def test_valid_analysis(valid_analysis):

    analysis = AnalysisResponse(**valid_analysis)

    assert analysis.message_id == "msg_001"

    assert len(analysis.requirements) == 1
    assert len(analysis.questions) == 1
    assert len(analysis.warnings) == 0
    assert analysis.requirements[0].id == "req_001"
    assert analysis.questions[0].requirement_ids[0] == analysis.requirements[0].id
    assert analysis.requirements[0].evidence[0].message_id == analysis.message_id
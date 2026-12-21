import pytest
from pydantic import ValidationError

from app.schemas.ai import QuizGenerateRequest, QuizGeneration, SummaryRequest


def test_summary_rejects_blank_text() -> None:
    with pytest.raises(ValidationError):
        SummaryRequest(text="   ")


def test_quiz_request_rejects_invalid_count() -> None:
    with pytest.raises(ValidationError):
        QuizGenerateRequest(
            title="Test",
            topic="Topic",
            difficulty="easy",
            question_count=26,
        )


def test_quiz_accepts_question_field_from_provider() -> None:
    quiz = QuizGeneration.model_validate({
        "questions": [{
            "question": "What is a computer?",
            "options": ["A", "B", "C", "D"],
            "correct_option_index": 0,
            "explanation": "A computer processes data.",
        }],
    })

    assert quiz.questions[0].prompt == "What is a computer?"

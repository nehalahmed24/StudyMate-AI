from typing import Literal

from pydantic import AliasChoices, BaseModel, Field, field_validator


class SummaryRequest(BaseModel):
    text: str = Field(min_length=1, max_length=100_000)
    style: Literal["concise", "detailed", "exam_focus"] = "concise"
    include_study_questions: bool = True

    @field_validator("text")
    @classmethod
    def text_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Text must not be blank.")
        return value


class NoteSummaryRequest(BaseModel):
    style: Literal["concise", "detailed", "exam_focus"] = "concise"
    include_study_questions: bool = True


class SummaryResult(BaseModel):
    summary: str = Field(min_length=1)
    key_points: list[str] = Field(min_length=1)
    study_questions: list[str] = Field(default_factory=list)


class QuizQuestion(BaseModel):
    prompt: str = Field(
        min_length=1,
        validation_alias=AliasChoices("prompt", "question"),
    )
    options: list[str] = Field(min_length=4, max_length=4)
    correct_option_index: int = Field(ge=0, le=3)
    explanation: str = Field(min_length=1)

    @field_validator("options")
    @classmethod
    def options_are_nonblank(cls, value: list[str]) -> list[str]:
        if any(not option.strip() for option in value):
            raise ValueError("Options must not be blank.")
        return value


class QuizGeneration(BaseModel):
    questions: list[QuizQuestion] = Field(min_length=1)


class QuizGenerateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    topic: str = Field(min_length=1, max_length=500)
    difficulty: Literal["easy", "medium", "hard"]
    question_count: int = Field(ge=1, le=25)
    source_note_id: str | None = None


class QuizMetadata(BaseModel):
    id: str
    title: str
    topic: str
    difficulty: str
    question_count: int
    source_note_id: str | None
    created_at: str


class SafeQuizQuestion(BaseModel):
    id: str
    position: int
    prompt: str
    options: list[str]


class SafeQuiz(BaseModel):
    id: str
    title: str
    topic: str
    difficulty: str
    question_count: int
    questions: list[SafeQuizQuestion]


class QuizAnswerSubmit(BaseModel):
    question_id: str
    selected_option_index: int = Field(ge=0, le=3)


class QuizSubmitRequest(BaseModel):
    answers: list[QuizAnswerSubmit] = Field(min_length=1)


class QuizQuestionResult(BaseModel):
    question_id: str
    selected_option_index: int
    correct_option_index: int
    is_correct: bool
    explanation: str


class QuizSubmissionResult(BaseModel):
    quiz_id: str
    score: int
    correct_count: int
    wrong_count: int
    total: int
    results: list[QuizQuestionResult]

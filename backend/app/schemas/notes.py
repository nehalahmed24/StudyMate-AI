from pydantic import BaseModel, Field, field_validator


class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    content: str = Field(min_length=1)

    @field_validator("title", "content")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("The value must not be blank.")
        return value


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    content: str | None = Field(default=None, min_length=1)

    @field_validator("title", "content")
    @classmethod
    def not_blank(cls, value: str | None) -> str | None:
        if value is not None and not value.strip():
            raise ValueError("The value must not be blank.")
        return value


class Note(BaseModel):
    id: str
    title: str
    content: str
    summary: str | None = None
    key_points: list[str] | None = None
    summary_generated_at: str | None = None
    created_at: str
    updated_at: str


class NoteList(BaseModel):
    items: list[Note]

from pydantic import BaseModel, Field


class ConversationCreate(BaseModel):
    title: str = Field(default="New study chat", min_length=1, max_length=120)


class Conversation(BaseModel):
    id: str
    title: str
    model: str | None = None
    created_at: str
    updated_at: str


class ConversationList(BaseModel):
    items: list[Conversation]


class ChatMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=8_192)


class ChatMessage(BaseModel):
    id: str
    role: str
    content: str
    created_at: str


class ConversationDetail(BaseModel):
    conversation: Conversation
    messages: list[ChatMessage]

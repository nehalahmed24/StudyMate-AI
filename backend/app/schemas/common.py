from pydantic import BaseModel


class ErrorResponse(BaseModel):
    code: str
    message: str
    details: list[dict] | None = None
    request_id: str

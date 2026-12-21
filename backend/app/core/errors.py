from dataclasses import dataclass
from typing import Any


@dataclass
class AppError(Exception):
    status_code: int
    code: str
    message: str
    details: list[dict[str, Any]] | None = None


class UnauthorizedError(AppError):
    def __init__(self, message: str = "Authentication is required.") -> None:
        super().__init__(401, "UNAUTHORIZED", message)


class ForbiddenError(AppError):
    def __init__(self, message: str = "Access to this resource is denied.") -> None:
        super().__init__(403, "FORBIDDEN", message)


class NotFoundError(AppError):
    def __init__(self, message: str = "The requested resource was not found.") -> None:
        super().__init__(404, "NOT_FOUND", message)


class ValidationError(AppError):
    def __init__(self, message: str, details: list[dict[str, Any]] | None = None) -> None:
        super().__init__(400, "VALIDATION_ERROR", message, details)


class ProviderError(AppError):
    def __init__(self, message: str = "The AI provider is temporarily unavailable.") -> None:
        super().__init__(502, "AI_PROVIDER_ERROR", message)


class InvalidAIOutputError(AppError):
    def __init__(self, message: str = "The AI response was invalid.") -> None:
        super().__init__(502, "AI_OUTPUT_INVALID", message)


class InternalError(AppError):
    def __init__(self) -> None:
        super().__init__(500, "INTERNAL_ERROR", "An unexpected error occurred.")

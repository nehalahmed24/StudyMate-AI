from fastapi import Depends, Header

from app.core.config import Settings, get_settings
from app.core.errors import UnauthorizedError
from app.services.supabase import SupabaseClient


def get_access_token(authorization: str | None = Header(default=None)) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise UnauthorizedError()
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise UnauthorizedError()
    return token


def get_supabase_client(
    access_token: str = Depends(get_access_token),
    settings: Settings = Depends(get_settings),
) -> SupabaseClient:
    return SupabaseClient(settings, access_token)

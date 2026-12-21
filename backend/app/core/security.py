from fastapi import Header
from httpx import AsyncClient, HTTPError

from app.core.config import get_settings
from app.core.errors import UnauthorizedError


async def get_current_user_id(authorization: str | None = Header(default=None)) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise UnauthorizedError()

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise UnauthorizedError()

    settings = get_settings()
    async with AsyncClient(timeout=10) as client:
        try:
            response = await client.get(
                f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
                headers={
                    "Authorization": f"Bearer {token}",
                    "apikey": settings.supabase_anon_key.get_secret_value(),
                },
            )
        except HTTPError as exc:
            raise UnauthorizedError("Supabase authentication is unavailable.") from exc

    if response.status_code != 200:
        raise UnauthorizedError("The access token is invalid or expired.")

    user_id = response.json().get("id")
    if not isinstance(user_id, str) or not user_id:
        raise UnauthorizedError("The access token does not contain a valid user.")
    return user_id

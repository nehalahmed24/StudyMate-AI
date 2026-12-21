import pytest

from app.core.config import Settings
from app.core.errors import UnauthorizedError
from app.core.security import get_current_user_id


class FakeAsyncClient:
    def __init__(self, *, timeout: float) -> None:
        self.timeout = timeout

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_args) -> None:
        return None

    async def get(self, url: str, headers: dict[str, str]):
        assert url.endswith("/auth/v1/user")
        assert headers["Authorization"] == "Bearer valid-token"
        assert headers["apikey"] == "test-anon"

        class Response:
            status_code = 200

            @staticmethod
            def json():
                return {"id": "test-user"}

        return Response()


@pytest.mark.asyncio
async def test_supabase_access_token_is_verified(monkeypatch) -> None:
    settings = Settings(
        supabase_url="https://example.supabase.co",
        supabase_anon_key="test-anon",
        openrouter_api_key="test-key",
        openrouter_model="test/model",
    )
    monkeypatch.setattr("app.core.security.get_settings", lambda: settings)
    monkeypatch.setattr("app.core.security.AsyncClient", FakeAsyncClient)

    user_id = await get_current_user_id("Bearer valid-token")
    assert user_id == "test-user"


@pytest.mark.asyncio
async def test_missing_access_token_is_rejected() -> None:
    with pytest.raises(UnauthorizedError):
        await get_current_user_id(None)

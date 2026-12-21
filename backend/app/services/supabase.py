from typing import Any

from httpx import AsyncClient, HTTPError

from app.core.config import Settings
from app.core.errors import InternalError


class SupabaseError(Exception):
    pass


class SupabaseClient:
    def __init__(
        self,
        settings: Settings,
        access_token: str,
        client: AsyncClient | None = None,
    ) -> None:
        self.settings = settings
        self.access_token = access_token
        self.client = client
        self.base_url = settings.supabase_url.rstrip("/")
        self.anon_key = settings.supabase_anon_key.get_secret_value()

    def _headers(self, prefer: str | None = None) -> dict[str, str]:
        headers = {
            "Authorization": f"Bearer {self.access_token}",
            "apikey": self.anon_key,
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    async def request(
        self,
        method: str,
        table: str,
        *,
        params: dict[str, str] | None = None,
        json: Any = None,
        prefer: str | None = None,
    ) -> Any:
        url = f"{self.base_url}/rest/v1/{table}"
        headers = self._headers(prefer)
        client = self.client or AsyncClient(timeout=15)
        try:
            response = await client.request(method, url, params=params, json=json, headers=headers)
        except HTTPError as exc:
            raise SupabaseError("Supabase request failed.") from exc
        finally:
            if self.client is None:
                await client.aclose()

        if response.status_code >= 400:
            raise SupabaseError(f"Supabase returned {response.status_code}.")
        if response.status_code == 204 or not response.content:
            return None
        return response.json()

    async def select(
        self,
        table: str,
        *,
        columns: str = "*",
        filters: dict[str, str] | None = None,
        order: str | None = None,
        limit: int | None = None,
    ) -> list[dict[str, Any]]:
        params = {"select": columns}
        params.update(filters or {})
        if order:
            params["order"] = order
        if limit:
            params["limit"] = str(limit)
        result = await self.request("GET", table, params=params)
        return result if isinstance(result, list) else []

    async def insert(
        self,
        table: str,
        row: dict[str, Any],
        *,
        return_row: bool = True,
    ) -> dict[str, Any]:
        result = await self.request(
            "POST",
            table,
            json=row,
            prefer="return=representation" if return_row else "return=minimal",
        )
        if return_row and isinstance(result, list) and result:
            return result[0]
        if return_row:
            raise SupabaseError("Supabase did not return the inserted row.")
        return {}

    async def insert_many(
        self,
        table: str,
        rows: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        result = await self.request(
            "POST",
            table,
            json=rows,
            prefer="return=representation",
        )
        if not isinstance(result, list):
            raise SupabaseError("Supabase did not return inserted rows.")
        return result

    async def update(
        self,
        table: str,
        filters: dict[str, str],
        changes: dict[str, Any],
    ) -> None:
        await self.request("PATCH", table, params=filters, json=changes, prefer="return=minimal")

    async def delete(self, table: str, filters: dict[str, str]) -> None:
        await self.request("DELETE", table, params=filters, prefer="return=minimal")


def map_supabase_error(error: SupabaseError) -> InternalError:
    return InternalError()

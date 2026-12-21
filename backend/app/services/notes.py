from typing import Any

from app.core.errors import NotFoundError
from app.services.supabase import SupabaseClient


class NoteService:
    def __init__(self, supabase: SupabaseClient) -> None:
        self.supabase = supabase

    async def list_notes(self, user_id: str) -> list[dict[str, Any]]:
        return await self.supabase.select(
            "notes",
            columns="id,title,content,summary,key_points,summary_generated_at,created_at,updated_at",
            filters={"user_id": f"eq.{user_id}"},
            order="updated_at.desc",
        )

    async def create_note(self, user_id: str, title: str, content: str) -> dict[str, Any]:
        return await self.supabase.insert(
            "notes",
            {"user_id": user_id, "title": title, "content": content},
        )

    async def get_note(self, note_id: str, user_id: str) -> dict[str, Any]:
        rows = await self.supabase.select(
            "notes",
            columns="id,title,content,summary,key_points,summary_generated_at,created_at,updated_at",
            filters={"id": f"eq.{note_id}", "user_id": f"eq.{user_id}"},
            limit=1,
        )
        if not rows:
            raise NotFoundError("Note not found.")
        return rows[0]

    async def update_note(
        self,
        note_id: str,
        user_id: str,
        changes: dict[str, Any],
    ) -> dict[str, Any]:
        await self.get_note(note_id, user_id)
        if "content" in changes:
            changes.update({"summary": None, "key_points": None, "summary_generated_at": None})
        await self.supabase.update(
            "notes",
            {"id": f"eq.{note_id}", "user_id": f"eq.{user_id}"},
            changes,
        )
        return await self.get_note(note_id, user_id)

    async def delete_note(self, note_id: str, user_id: str) -> None:
        await self.get_note(note_id, user_id)
        await self.supabase.delete(
            "notes",
            {"id": f"eq.{note_id}", "user_id": f"eq.{user_id}"},
        )

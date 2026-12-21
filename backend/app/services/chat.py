from typing import Any

from app.core.config import Settings
from app.core.errors import NotFoundError
from app.services.supabase import SupabaseClient


class ChatService:
    def __init__(self, supabase: SupabaseClient, settings: Settings) -> None:
        self.supabase = supabase
        self.settings = settings

    async def create_conversation(self, user_id: str, title: str) -> dict[str, Any]:
        return await self.supabase.insert(
            "conversations",
            {"user_id": user_id, "title": title},
        )

    async def list_conversations(self, user_id: str) -> list[dict[str, Any]]:
        return await self.supabase.select(
            "conversations",
            columns="id,title,model,created_at,updated_at",
            filters={"user_id": f"eq.{user_id}"},
            order="updated_at.desc",
        )

    async def get_conversation(self, conversation_id: str, user_id: str) -> dict[str, Any]:
        rows = await self.supabase.select(
            "conversations",
            columns="id,title,model,created_at,updated_at",
            filters={
                "id": f"eq.{conversation_id}",
                "user_id": f"eq.{user_id}",
            },
            limit=1,
        )
        if not rows:
            raise NotFoundError("Conversation not found.")
        return rows[0]

    async def get_messages(self, conversation_id: str, limit: int = 50) -> list[dict[str, Any]]:
        return await self.supabase.select(
            "chat_messages",
            columns="id,role,content,created_at",
            filters={"conversation_id": f"eq.{conversation_id}"},
            order="created_at.asc",
            limit=limit,
        )

    async def prepare_message(
        self,
        conversation_id: str,
        user_id: str,
        content: str,
    ) -> tuple[dict[str, Any], list[dict[str, str]]]:
        await self.get_conversation(conversation_id, user_id)
        message = await self.supabase.insert(
            "chat_messages",
            {
                "conversation_id": conversation_id,
                "role": "user",
                "content": content,
            },
        )
        rows = await self.supabase.select(
            "chat_messages",
            columns="role,content",
            filters={"conversation_id": f"eq.{conversation_id}"},
            order="created_at.desc",
            limit=self.settings.chat_context_messages,
        )
        context = [
            {"role": row["role"], "content": row["content"]}
            for row in rows
            if row.get("role") in {"user", "assistant"}
        ][::-1]
        return message, context

    async def persist_assistant_message(
        self,
        conversation_id: str,
        content: str,
        model: str,
    ) -> dict[str, Any]:
        return await self.supabase.insert(
            "chat_messages",
            {
                "conversation_id": conversation_id,
                "role": "assistant",
                "content": content,
                "model": model,
            },
        )

from fastapi import APIRouter, Depends

from app.api.deps import get_supabase_client
from app.core.security import get_current_user_id
from app.schemas.notes import Note, NoteCreate, NoteList, NoteUpdate
from app.services.notes import NoteService
from app.services.supabase import SupabaseClient

router = APIRouter(prefix="/notes", tags=["notes"])


@router.get("", response_model=NoteList)
async def list_notes(
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
) -> dict:
    return {"items": await NoteService(supabase).list_notes(user_id)}


@router.post("", response_model=Note, status_code=201)
async def create_note(
    body: NoteCreate,
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
) -> dict:
    return await NoteService(supabase).create_note(user_id, body.title, body.content)


@router.get("/{note_id}", response_model=Note)
async def get_note(
    note_id: str,
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
) -> dict:
    return await NoteService(supabase).get_note(note_id, user_id)


@router.patch("/{note_id}", response_model=Note)
async def update_note(
    note_id: str,
    body: NoteUpdate,
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
) -> dict:
    changes = body.model_dump(exclude_none=True)
    return await NoteService(supabase).update_note(note_id, user_id, changes)


@router.delete("/{note_id}", status_code=204)
async def delete_note(
    note_id: str,
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
) -> None:
    await NoteService(supabase).delete_note(note_id, user_id)

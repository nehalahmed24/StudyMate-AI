from datetime import UTC, datetime

from fastapi import APIRouter, Depends

from app.api.deps import get_supabase_client
from app.core.config import Settings, get_settings
from app.core.security import get_current_user_id
from app.schemas.ai import NoteSummaryRequest, SummaryRequest, SummaryResult
from app.services.openrouter import OpenRouterService
from app.services.supabase import SupabaseClient

router = APIRouter(tags=["summaries"])


@router.post("/summaries", response_model=SummaryResult)
async def summarize_text(
    body: SummaryRequest,
    _user_id: str = Depends(get_current_user_id),
    settings: Settings = Depends(get_settings),
) -> SummaryResult:
    return await OpenRouterService(settings).generate_summary(
        body.text,
        body.style,
        body.include_study_questions,
    )


@router.post("/notes/{note_id}/summarize", response_model=SummaryResult)
async def summarize_note(
    note_id: str,
    body: NoteSummaryRequest,
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
    settings: Settings = Depends(get_settings),
) -> SummaryResult:
    rows = await supabase.select(
        "notes",
        columns="id,content",
        filters={"id": f"eq.{note_id}", "user_id": f"eq.{user_id}"},
        limit=1,
    )
    if not rows:
        from app.core.errors import NotFoundError

        raise NotFoundError("Note not found.")

    result = await OpenRouterService(settings).generate_summary(
        rows[0]["content"],
        body.style,
        body.include_study_questions,
    )
    await supabase.update(
        "notes",
        {"id": f"eq.{note_id}"},
        {
            "summary": result.summary,
            "key_points": result.key_points,
            "summary_generated_at": datetime.now(UTC).isoformat(),
        },
    )
    return result

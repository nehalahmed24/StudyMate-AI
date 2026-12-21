import json

import httpx
import pytest

from app.core.config import Settings
from app.core.errors import InvalidAIOutputError
from app.services.openrouter import OpenRouterService


def settings() -> Settings:
    return Settings(
        supabase_url="https://example.supabase.co",
        supabase_anon_key="test-anon",
        openrouter_api_key="test-key",
        openrouter_model="test/model",
        frontend_url="http://localhost:5173",
    )


@pytest.mark.asyncio
async def test_summary_is_parsed_and_validated() -> None:
    payload = {
        "choices": [{
            "message": {
                "content": json.dumps({
                    "summary": "A clear summary.",
                    "key_points": ["Point one"],
                    "study_questions": ["Why?"],
                })
            }
        }]
    }
    transport = httpx.MockTransport(lambda request: httpx.Response(200, json=payload))
    async with httpx.AsyncClient(transport=transport) as client:
        service = OpenRouterService(settings(), client)
        result = await service.generate_summary("Source", "concise", True)
    assert result.summary == "A clear summary."
    assert result.key_points == ["Point one"]


@pytest.mark.asyncio
async def test_quiz_count_must_match_request() -> None:
    payload = {
        "choices": [{
            "message": {
                "content": json.dumps({
                    "questions": [{
                        "prompt": "Question?",
                        "options": ["A", "B", "C", "D"],
                        "correct_option_index": 0,
                        "explanation": "A is correct.",
                    }]
                })
            }
        }]
    }
    transport = httpx.MockTransport(lambda request: httpx.Response(200, json=payload))
    async with httpx.AsyncClient(transport=transport) as client:
        service = OpenRouterService(settings(), client)
        with pytest.raises(InvalidAIOutputError):
            await service.generate_quiz("Topic", "easy", 2)


@pytest.mark.asyncio
async def test_chat_stream_yields_deltas() -> None:
    body = (
        'data: {"choices":[{"delta":{"content":"Hello "}}]}\n\n'
        'data: {"choices":[{"delta":{"content":"student"}}]}\n\n'
        "data: [DONE]\n\n"
    )
    transport = httpx.MockTransport(
        lambda request: httpx.Response(
            200,
            text=body,
            headers={"content-type": "text/event-stream"},
        )
    )
    async with httpx.AsyncClient(transport=transport) as client:
        service = OpenRouterService(settings(), client)
        chunks = [chunk async for chunk in service.chat_stream([
            {"role": "system", "content": "Tutor"},
            {"role": "user", "content": "Hi"},
        ])]
    assert chunks == ["Hello ", "student"]

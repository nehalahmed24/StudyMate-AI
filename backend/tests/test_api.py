import os

os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "test-anon")
os.environ.setdefault("OPENROUTER_API_KEY", "test-openrouter")
os.environ.setdefault("OPENROUTER_MODEL", "test/model")

from fastapi.testclient import TestClient

from app.core.security import get_current_user_id
from app.main import app

client = TestClient(app)


def test_health_is_public() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.headers["X-Request-ID"]


def test_protected_endpoint_requires_bearer_token() -> None:
    response = client.post(
        "/api/v1/summaries",
        json={"text": "Source", "style": "concise", "include_study_questions": True},
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "UNAUTHORIZED"


def test_summarizer_uses_authenticated_dependency(monkeypatch) -> None:
    async def fake_summary(self, text, style, include_study_questions):
        from app.schemas.ai import SummaryResult

        return SummaryResult(
            summary=f"Summary of {text}",
            key_points=["Key point"],
            study_questions=["Question?"] if include_study_questions else [],
        )

    monkeypatch.setattr(
        "app.services.openrouter.OpenRouterService.generate_summary",
        fake_summary,
    )
    app.dependency_overrides[get_current_user_id] = lambda: "test-user"
    try:
        response = client.post(
            "/api/v1/summaries",
            json={
                "text": "Source text",
                "style": "concise",
                "include_study_questions": True,
            },
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json()["summary"] == "Summary of Source text"

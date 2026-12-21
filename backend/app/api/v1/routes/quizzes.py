from datetime import UTC, datetime

from fastapi import APIRouter, Depends

from app.api.deps import get_supabase_client
from app.core.config import Settings, get_settings
from app.core.errors import NotFoundError, ValidationError
from app.core.security import get_current_user_id
from app.schemas.ai import (
    QuizGenerateRequest,
    QuizMetadata,
    QuizSubmissionResult,
    QuizSubmitRequest,
    SafeQuiz,
)
from app.services.openrouter import OpenRouterService
from app.services.supabase import SupabaseClient, SupabaseError

router = APIRouter(prefix="/quizzes", tags=["quizzes"])


@router.post("/generate", response_model=QuizMetadata, status_code=201)
async def generate_quiz(
    body: QuizGenerateRequest,
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
    settings: Settings = Depends(get_settings),
) -> dict:
    source_text = body.topic
    if body.source_note_id:
        note_rows = await supabase.select(
            "notes",
            columns="content",
            filters={"id": f"eq.{body.source_note_id}", "user_id": f"eq.{user_id}"},
            limit=1,
        )
        if not note_rows:
            raise NotFoundError("Source note not found.")
        source_text = note_rows[0]["content"]

    generation = await OpenRouterService(settings).generate_quiz(
        source_text,
        body.difficulty,
        body.question_count,
    )
    quiz = await supabase.insert(
        "quizzes",
        {
            "user_id": user_id,
            "source_note_id": body.source_note_id,
            "title": body.title,
            "topic": body.topic,
            "difficulty": body.difficulty,
            "question_count": body.question_count,
            "status": "ready",
        },
    )
    try:
        await supabase.insert_many(
            "quiz_questions",
            [
                {
                    "quiz_id": quiz["id"],
                    "position": position,
                    "prompt": question.prompt,
                    "options": question.options,
                    "correct_option_index": question.correct_option_index,
                    "explanation": question.explanation,
                }
                for position, question in enumerate(generation.questions, start=1)
            ],
        )
    except SupabaseError:
        await supabase.delete("quizzes", {"id": f"eq.{quiz['id']}"})
        raise

    return {
        "id": quiz["id"],
        "title": quiz["title"],
        "topic": quiz["topic"],
        "difficulty": quiz["difficulty"],
        "question_count": quiz["question_count"],
        "source_note_id": quiz.get("source_note_id"),
        "created_at": quiz["created_at"],
    }


@router.get("/{quiz_id}", response_model=SafeQuiz)
async def get_quiz(
    quiz_id: str,
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
) -> dict:
    quiz_rows = await supabase.select(
        "quizzes",
        columns="id,title,topic,difficulty,question_count",
        filters={"id": f"eq.{quiz_id}", "user_id": f"eq.{user_id}"},
        limit=1,
    )
    if not quiz_rows:
        raise NotFoundError("Quiz not found.")

    questions = await supabase.select(
        "quiz_questions",
        columns="id,position,prompt,options",
        filters={"quiz_id": f"eq.{quiz_id}"},
        order="position.asc",
    )
    return {**quiz_rows[0], "questions": questions}


@router.post("/{quiz_id}/submit", response_model=QuizSubmissionResult)
async def submit_quiz(
    quiz_id: str,
    body: QuizSubmitRequest,
    user_id: str = Depends(get_current_user_id),
    supabase: SupabaseClient = Depends(get_supabase_client),
) -> dict:
    quiz_rows = await supabase.select(
        "quizzes",
        columns="id",
        filters={"id": f"eq.{quiz_id}", "user_id": f"eq.{user_id}"},
        limit=1,
    )
    if not quiz_rows:
        raise NotFoundError("Quiz not found.")

    questions = await supabase.select(
        "quiz_questions",
        columns="id,correct_option_index,explanation",
        filters={"quiz_id": f"eq.{quiz_id}"},
        order="position.asc",
    )
    answer_map = {
        answer.question_id: answer.selected_option_index
        for answer in body.answers
    }
    if len(answer_map) != len(body.answers):
        raise ValidationError("Each question can only be answered once.")
    if set(answer_map) != {question["id"] for question in questions}:
        raise ValidationError("Every quiz question must be answered.")

    results = []
    correct_count = 0
    for question in questions:
        selected = answer_map[question["id"]]
        is_correct = selected == question["correct_option_index"]
        correct_count += int(is_correct)
        results.append({
            "question_id": question["id"],
            "selected_option_index": selected,
            "correct_option_index": question["correct_option_index"],
            "is_correct": is_correct,
            "explanation": question["explanation"],
        })

    total = len(questions)
    score = round(correct_count * 100 / total) if total else 0
    attempt = await supabase.insert(
        "quiz_attempts",
        {
            "quiz_id": quiz_id,
            "user_id": user_id,
            "status": "submitted",
            "score": score,
            "correct_count": correct_count,
            "submitted_at": datetime.now(UTC).isoformat(),
        },
    )
    try:
        await supabase.insert_many(
            "quiz_answers",
            [
                {
                    "attempt_id": attempt["id"],
                    "question_id": result["question_id"],
                    "selected_option_index": result["selected_option_index"],
                    "is_correct": result["is_correct"],
                }
                for result in results
            ],
        )
    except SupabaseError:
        await supabase.delete("quiz_attempts", {"id": f"eq.{attempt['id']}"})
        raise

    return {
        "quiz_id": quiz_id,
        "score": score,
        "correct_count": correct_count,
        "wrong_count": total - correct_count,
        "total": total,
        "results": results,
    }

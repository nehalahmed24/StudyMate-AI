from fastapi import APIRouter

from app.api.v1.routes.conversations import router as conversations_router
from app.api.v1.routes.notes import router as notes_router
from app.api.v1.routes.quizzes import router as quizzes_router
from app.api.v1.routes.summaries import router as summaries_router

router = APIRouter()
router.include_router(conversations_router)
router.include_router(notes_router)
router.include_router(summaries_router)
router.include_router(quizzes_router)

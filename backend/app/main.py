"""FastAPI application entry point.

Run from the ``backend`` directory:

    uvicorn app.main:app --reload --port 8000

Interactive docs: http://127.0.0.1:8000/docs
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app import __version__
from app.api.router import api_router
from app.core.config import get_settings
from app.core.errors import APIError
from app.core.logging import configure_logging

configure_logging()
logger = logging.getLogger(__name__)


def _error_body(code: str, message: str, details=None) -> dict:
    return {"error": {"code": code, "message": message, "details": details}}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    logger.info(
        "Starting %s v%s (env=%s, planner=%s)",
        settings.app_name,
        __version__,
        settings.app_env,
        "langchain_agent" if settings.agent_configured else "rule_based_sample",
    )
    if not settings.agent_configured:
        logger.warning(
            "GOOGLE_API_KEY is not set — /api/itinerary will use the rule-based "
            "sample planner and mark responses as not AI-generated."
        )
    yield
    logger.info("Shutting down %s", settings.app_name)


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=__version__,
        description=(
            "Backend for the Agentic AI-Based Travel Planning Assistant (LangChain). "
            "Seed data is sample content for an academic project: no live flights, "
            "hotels or weather, and no booking endpoints."
        ),
        lifespan=lifespan,
    )

    # --- CORS: allow production Vercel frontend, preview branches, and local dev ---
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$|^https://[\w-]+(?:\.[\w-]+)*\.vercel\.app$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # --- Error handlers: one consistent JSON shape -------------------------
    @app.exception_handler(APIError)
    async def handle_api_error(_request: Request, exc: APIError) -> JSONResponse:
        logger.warning("%s: %s", exc.code, exc.message)
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_body(exc.code, exc.message, exc.details),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details = []
        for error in exc.errors():
            location = ".".join(str(part) for part in error.get("loc", [])[1:])
            details.append(
                {
                    "field": location or "body",
                    "message": error.get("msg", "invalid value"),
                    "type": error.get("type", "value_error"),
                }
            )
        return JSONResponse(
            status_code=422,
            content=_error_body(
                "validation_error",
                "The trip brief is invalid. Check the highlighted fields.",
                details,
            ),
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_error(
        _request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_body("http_error", str(exc.detail), None),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error: %s", exc)
        return JSONResponse(
            status_code=500,
            content=_error_body(
                "internal_error",
                "An unexpected error occurred. Please try again later.",
                None,
            ),
        )

    app.include_router(api_router, prefix="/api")

    @app.get("/", include_in_schema=False)
    def root() -> dict:
        return {
            "service": settings.app_name,
            "version": __version__,
            "docs": "/docs",
            "health": "/api/health",
            "itinerary": "POST /api/itinerary",
        }

    return app


app = create_app()

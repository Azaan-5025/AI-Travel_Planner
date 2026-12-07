"""Typed application errors.

Every expected failure is raised as an ``APIError`` subclass. The handlers in
``app.main`` turn these into a consistent JSON body:

    {"error": {"code": "...", "message": "...", "details": ...}}

Keeping errors typed makes the routes small and the responses predictable.
"""

from typing import Any


class APIError(Exception):
    """Base class for errors that should reach the client as clean JSON."""

    status_code: int = 500
    code: str = "internal_error"
    message: str = "Something went wrong on the server."

    def __init__(
        self,
        message: str | None = None,
        *,
        details: Any = None,
    ) -> None:
        self.message = message or self.message
        self.details = details
        super().__init__(self.message)


class DestinationNotFound(APIError):
    """The requested destination is not in the seed dataset."""

    status_code = 404
    code = "destination_not_found"
    message = "That destination is not in the sample dataset yet."

    def __init__(self, destination: str, available: list[str]) -> None:
        super().__init__(
            f"Destination '{destination}' is not in the sample dataset.",
            details={
                "requested": destination,
                "available_destinations": available,
            },
        )


class AgentNotConfigured(APIError):
    """The LangChain agent cannot run (no key or missing packages)."""

    status_code = 503
    code = "agent_not_configured"
    message = (
        "The LangChain agent is not configured. Add a model key to backend/.env "
        "or use the rule-based sample planner."
    )


class AgentExecutionError(APIError):
    """The agent was configured but failed to produce a usable itinerary."""

    status_code = 502
    code = "agent_execution_failed"
    message = "The agent could not complete the itinerary. Please try again."

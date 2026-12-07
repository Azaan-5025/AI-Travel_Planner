"""Budget tool: deterministic category split, owned by the server."""

from langchain_core.tools import tool

from app.services.budget_service import build_budget


@tool
def plan_budget(total_budget_inr: float, travellers: int, nights: int) -> dict:
    """Split a trip budget into planning categories.

    Use this tool for any cost maths instead of estimating numbers yourself.
    The split is a fixed planning default, not market pricing.

    Args:
        total_budget_inr: Total trip budget in Indian rupees.
        travellers: Number of travellers.
        nights: Number of nights.
    """
    breakdown = build_budget(total_budget_inr, travellers, nights)

    return {
        "tool": "plan_budget",
        "source": "budget_service",
        "note": "Fixed planning percentages, not live market prices.",
        "budget": breakdown.model_dump(),
    }

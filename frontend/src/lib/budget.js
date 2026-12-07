import { budgetCategories } from "../data/demoData.js";
import { travelStyles } from "../data/destinations.js";

/**
 * Split a total trip budget into categories. Pure frontend maths for the UI
 * prototype — the LangChain budget tool will own this later on the server.
 */
export function computeBudget({ total, travellers = 1, nights = 1, style = "comfort" }) {
  const multiplier =
    travelStyles.find((item) => item.id === style)?.multiplier ?? 1;
  const perPerson = total / Math.max(travellers, 1);

  const categories = budgetCategories.map((category) => ({
    ...category,
    amount: Math.round(total * category.share),
    perDay: Math.round((total * category.share) / Math.max(nights, 1)),
  }));

  return {
    total,
    travellers,
    nights,
    multiplier,
    perPerson,
    perPersonPerDay: Math.round(perPerson / Math.max(nights, 1)),
    categories,
    dailyAllIn: Math.round(total / Math.max(nights, 1)),
  };
}

export const chartTooltipStyle = {
  borderRadius: 14,
  border: "1px solid rgba(11,29,38,0.08)",
  boxShadow: "0 18px 40px -24px rgba(11,29,38,0.35)",
  fontSize: 12,
  padding: "8px 12px",
};

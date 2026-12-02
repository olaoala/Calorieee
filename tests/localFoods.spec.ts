import { describe, expect, it } from "vitest";
import { LOCAL_FOODS } from "@/lib/localFoods";

// Grams in a serving label: "100 g", "1 piece (40g)", "1 wrap (200 g)".
function gramsIn(unitLabel: string): number | null {
  const match = /(\d+(?:\.\d+)?)\s*g\b/.exec(unitLabel);
  return match ? Number(match[1]) : null;
}

describe("local food catalogue sanity", () => {
  it("states a gram weight for every serving, so calories can be checked", () => {
    const missing = LOCAL_FOODS.filter((f) => gramsIn(f.unitLabel) === null).map((f) => f.id);
    expect(missing).toEqual([]);
  });

  // Pure fat is ~900 kcal/100 g; no cooked dish here comes close to 600.
  // This catches per-100 g values filed under a "1 piece" label.
  it("has physically plausible energy density (under 600 kcal per 100 g)", () => {
    const implausible = LOCAL_FOODS.filter((f) => {
      const grams = gramsIn(f.unitLabel)!;
      return (f.caloriesPerUnit / grams) * 100 > 600;
    }).map((f) => `${f.id}: ${f.caloriesPerUnit} kcal / ${f.unitLabel}`);
    expect(implausible).toEqual([]);
  });

  it("has protein, carbs and fat that roughly add up to the stated calories (within 25%)", () => {
    const mismatched = LOCAL_FOODS.filter((f) => f.proteinG !== null && f.carbsG !== null && f.fatG !== null)
      .filter((f) => {
        const fromMacros = 4 * f.proteinG! + 4 * f.carbsG! + 9 * f.fatG!;
        const ratio = fromMacros / f.caloriesPerUnit;
        return ratio < 0.75 || ratio > 1.25;
      })
      .map((f) => f.id);
    expect(mismatched).toEqual([]);
  });

  it("logs one akara at about 88 kcal, not 330", () => {
    expect(LOCAL_FOODS.find((f) => f.id === "akara")?.caloriesPerUnit).toBe(88);
  });
});

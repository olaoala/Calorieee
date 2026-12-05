import type { FoodNutrients } from "@/features/food-search/types";
import type { NutritionFields } from "@/lib/types";

export interface ApiServing {
  quantity: number;
  unit: string;
}

export function parseApiServing(unitLabel: string): ApiServing {
  const match = unitLabel.match(/^\s*(\d+(?:\.\d+)?)\s*(.*)$/);
  return {
    quantity: match ? parseFloat(match[1]) : 1,
    unit: match?.[2]?.trim() || "serving",
  };
}

export function formatQuantity(quantity: number): string {
  return quantity % 1 === 0 ? String(quantity) : String(Math.round(quantity * 10) / 10);
}

export function computeCaloriesFromApiUnit(
  caloriesPerUnit: number,
  apiQuantity: number,
  quantity: number
): number {
  return Math.max(0, Math.round((caloriesPerUnit / apiQuantity) * quantity));
}

// Scales one nullable per-unit nutrient the same way calories are scaled:
// a straight ratio against the API's own serving quantity. Null stays
// null — an unknown nutrient is never turned into a number by scaling.
function scaleNutrient(
  perUnit: number | null,
  apiQuantity: number,
  quantity: number,
  decimals: number
): number | null {
  if (perUnit === null) return null;
  const factor = Math.pow(10, decimals);
  return Math.max(0, Math.round((perUnit / apiQuantity) * quantity * factor) / factor);
}

// Scales every macro on a FoodResult to the user's chosen quantity, on the
// same basis as computeCaloriesFromApiUnit, and returns a NutritionFields
// snapshot ready to attach to a logged meal or saved template.
export function scaleFoodNutrients(
  nutrients: FoodNutrients,
  apiQuantity: number,
  quantity: number
): Pick<NutritionFields, "protein_g" | "carbs_g" | "fat_g" | "fiber_g" | "sugar_g" | "sodium_mg"> {
  return {
    protein_g: scaleNutrient(nutrients.proteinG, apiQuantity, quantity, 1),
    carbs_g: scaleNutrient(nutrients.carbsG, apiQuantity, quantity, 1),
    fat_g: scaleNutrient(nutrients.fatG, apiQuantity, quantity, 1),
    fiber_g: scaleNutrient(nutrients.fiberG, apiQuantity, quantity, 1),
    sugar_g: scaleNutrient(nutrients.sugarG, apiQuantity, quantity, 1),
    sodium_mg: scaleNutrient(nutrients.sodiumMg, apiQuantity, quantity, 0),
  };
}

// Units that are already a weight or volume: portions are shown as amounts
// ("150 g"). Anything else (piece, serving, slice...) is shown as a count.
const MEASURED_UNITS = /^(g|gram|grams|ml|millilit(?:er|re)s?|oz|fl ?oz)$/i;

export interface PortionOption {
  /** Quantity in the food's own unit, ready for computeCaloriesFromApiUnit. */
  quantity: number;
  label: string;
}

function formatCount(n: number): string {
  if (n === 0.5) return "½";
  if (n % 1 === 0.5) return `${Math.floor(n)}½`;
  return formatQuantity(n);
}

export function isMeasuredUnit(unit: string): boolean {
  return MEASURED_UNITS.test(unit.trim());
}

/** Label for an amount, e.g. "150 g", "1½ pieces", "2 servings (1 cup)". */
export function formatPortion(quantity: number, unit: string): string {
  if (isMeasuredUnit(unit)) return `${formatQuantity(quantity)} ${unit}`;
  const plural = quantity > 1 && /^[a-z]+$/i.test(unit) && !unit.endsWith("s") ? `${unit}s` : unit;
  return `${formatCount(quantity)} ${quantity > 1 ? plural : unit}`;
}

/**
 * Quick portion choices around the food's estimated serving, so people tap
 * instead of typing: half, one, one and a half, two and three servings for
 * weights ("50 g"…"300 g"), and ½, 1, 2, 3, 4 for counted things.
 */
export function portionOptions(serving: ApiServing): PortionOption[] {
  const multiples = isMeasuredUnit(serving.unit) ? [0.5, 1, 1.5, 2, 3] : [0.5, 1, 2, 3, 4];
  return multiples.map((m) => {
    const quantity = Math.round(serving.quantity * m * 10) / 10;
    return { quantity, label: formatPortion(quantity, serving.unit) };
  });
}

/** Step for the − / + buttons: half the estimated serving. */
export function portionStep(serving: ApiServing): number {
  return Math.max(Math.round(serving.quantity * 5) / 10, 0.5);
}

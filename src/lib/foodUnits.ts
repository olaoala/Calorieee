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

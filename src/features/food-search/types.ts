// Per-unit macro values alongside caloriesPerUnit — same basis (the
// unitLabel serving), so they scale with the same quantity math. Null
// means the provider didn't report that nutrient; it is never guessed.
export interface FoodNutrients {
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
}

export const EMPTY_FOOD_NUTRIENTS: FoodNutrients = {
  proteinG: null,
  carbsG: null,
  fatG: null,
  fiberG: null,
  sugarG: null,
  sodiumMg: null,
};

export interface FoodResult extends FoodNutrients {
  id: string;
  source: "usda" | "off" | "local";
  name: string;
  brand?: string;
  caloriesPerUnit: number;
  unitLabel: string;
}

// Shared nutrient-extraction helpers for the food-search providers (USDA
// FoodData Central and Open Food Facts). Split out from the route handler
// so they can be unit-tested without a network call, and so both providers
// use one consistent "missing means null, never guessed" rule.

export interface UsdaNutrient {
  nutrientName?: string;
  unitName?: string;
  value?: number;
}

// A USDA food can report the same nutrient under slightly different names
// across data types (e.g. "Sugars, total including NLEA" vs the older
// "Sugars, total"), so each macro checks a short list of accepted names.
const USDA_NAMES: Record<string, string[]> = {
  energy: ["Energy"],
  protein: ["Protein"],
  carbs: ["Carbohydrate, by difference"],
  fat: ["Total lipid (fat)"],
  fiber: ["Fiber, total dietary"],
  sugar: ["Sugars, total including NLEA", "Sugars, total"],
  sodium: ["Sodium, Na"],
};

function findUsdaNutrient(
  nutrients: UsdaNutrient[],
  key: keyof typeof USDA_NAMES,
  unitName: string
): number | null {
  const names = USDA_NAMES[key];
  const match = nutrients.find(
    (n) =>
      typeof n.value === "number" &&
      n.unitName === unitName &&
      n.nutrientName != null &&
      names.includes(n.nutrientName)
  );
  return match ? (match.value as number) : null;
}

export function extractUsdaEnergy(nutrients: UsdaNutrient[]): number | null {
  return findUsdaNutrient(nutrients, "energy", "KCAL");
}

export interface UsdaMacros {
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
}

export function extractUsdaMacros(nutrients: UsdaNutrient[]): UsdaMacros {
  return {
    proteinG: findUsdaNutrient(nutrients, "protein", "G"),
    carbsG: findUsdaNutrient(nutrients, "carbs", "G"),
    fatG: findUsdaNutrient(nutrients, "fat", "G"),
    fiberG: findUsdaNutrient(nutrients, "fiber", "G"),
    sugarG: findUsdaNutrient(nutrients, "sugar", "G"),
    sodiumMg: findUsdaNutrient(nutrients, "sodium", "MG"),
  };
}

export interface OffNutriments {
  "energy-kcal_100g"?: number;
  "energy-kcal_serving"?: number;
  proteins_100g?: number;
  proteins_serving?: number;
  carbohydrates_100g?: number;
  carbohydrates_serving?: number;
  fat_100g?: number;
  fat_serving?: number;
  fiber_100g?: number;
  fiber_serving?: number;
  sugars_100g?: number;
  sugars_serving?: number;
  // Open Food Facts reports sodium in grams per basis, not milligrams.
  sodium_100g?: number;
  sodium_serving?: number;
}

export interface OffMacros {
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
}

function pick(value: number | undefined): number | null {
  return typeof value === "number" ? value : null;
}

// basis: "serving" uses the *_serving fields (paired with a serving_size
// label); "100g" uses the *_100g fields. Picking the wrong basis for the
// unitLabel actually shown would silently misreport every macro, so the
// caller must pass whichever basis it used for calories.
export function extractOffMacros(n: OffNutriments, basis: "serving" | "100g"): OffMacros {
  const suffix = basis === "serving" ? "_serving" : "_100g";
  const sodiumG = pick(n[`sodium${suffix}` as keyof OffNutriments] as number | undefined);
  return {
    proteinG: pick(n[`proteins${suffix}` as keyof OffNutriments] as number | undefined),
    carbsG: pick(n[`carbohydrates${suffix}` as keyof OffNutriments] as number | undefined),
    fatG: pick(n[`fat${suffix}` as keyof OffNutriments] as number | undefined),
    fiberG: pick(n[`fiber${suffix}` as keyof OffNutriments] as number | undefined),
    sugarG: pick(n[`sugars${suffix}` as keyof OffNutriments] as number | undefined),
    sodiumMg: sodiumG === null ? null : Math.round(sodiumG * 1000 * 10) / 10,
  };
}

import { describe, expect, it } from "vitest";
import { scaleFoodNutrients } from "../src/lib/foodUnits";
import { extractOffMacros, extractUsdaMacros, extractUsdaEnergy } from "../src/lib/nutritionParsing";
import type { FoodNutrients } from "../src/features/food-search/types";

describe("scaleFoodNutrients", () => {
  it("scales known nutrients proportionally to the chosen quantity", () => {
    const nutrients: FoodNutrients = {
      proteinG: 10,
      carbsG: 20,
      fatG: 5,
      fiberG: 2,
      sugarG: 8,
      sodiumMg: 100,
    };
    // 10 g protein per 100 g serving, logging 150 g -> 15 g protein, etc.
    const scaled = scaleFoodNutrients(nutrients, 100, 150);
    expect(scaled.protein_g).toBe(15);
    expect(scaled.carbs_g).toBe(30);
    expect(scaled.fat_g).toBe(7.5);
    expect(scaled.fiber_g).toBe(3);
    expect(scaled.sugar_g).toBe(12);
    expect(scaled.sodium_mg).toBe(150);
  });

  it("leaves unknown nutrients null instead of scaling a guess", () => {
    const nutrients: FoodNutrients = {
      proteinG: 10,
      carbsG: null,
      fatG: null,
      fiberG: null,
      sugarG: null,
      sodiumMg: null,
    };
    const scaled = scaleFoodNutrients(nutrients, 100, 50);
    expect(scaled.protein_g).toBe(5);
    expect(scaled.carbs_g).toBeNull();
    expect(scaled.fat_g).toBeNull();
    expect(scaled.fiber_g).toBeNull();
    expect(scaled.sugar_g).toBeNull();
    expect(scaled.sodium_mg).toBeNull();
  });

  it("never returns a negative value even for an unusual input", () => {
    const nutrients: FoodNutrients = {
      proteinG: 10,
      carbsG: null,
      fatG: null,
      fiberG: null,
      sugarG: null,
      sodiumMg: null,
    };
    const scaled = scaleFoodNutrients(nutrients, 100, -5);
    expect(scaled.protein_g).toBe(0);
  });
});

describe("extractUsdaEnergy / extractUsdaMacros", () => {
  const nutrients = [
    { nutrientName: "Energy", unitName: "KCAL", value: 165 },
    { nutrientName: "Protein", unitName: "G", value: 31 },
    { nutrientName: "Total lipid (fat)", unitName: "G", value: 3.6 },
    { nutrientName: "Carbohydrate, by difference", unitName: "G", value: 0 },
    { nutrientName: "Sodium, Na", unitName: "MG", value: 74 },
  ];

  it("reads energy and each macro by exact nutrient name and unit", () => {
    expect(extractUsdaEnergy(nutrients)).toBe(165);
    const macros = extractUsdaMacros(nutrients);
    expect(macros.proteinG).toBe(31);
    expect(macros.fatG).toBe(3.6);
    expect(macros.carbsG).toBe(0);
    expect(macros.sodiumMg).toBe(74);
  });

  it("leaves a macro null when USDA didn't report it, rather than defaulting to 0", () => {
    const macros = extractUsdaMacros(nutrients);
    expect(macros.fiberG).toBeNull();
    expect(macros.sugarG).toBeNull();
  });

  it("falls back to the older 'Sugars, total' name when NLEA sugars aren't present", () => {
    const withOlderSugarName = [...nutrients, { nutrientName: "Sugars, total", unitName: "G", value: 0 }];
    expect(extractUsdaMacros(withOlderSugarName).sugarG).toBe(0);
  });

  it("does not match a same-named nutrient reported in the wrong unit", () => {
    const wrongUnit = [{ nutrientName: "Sodium, Na", unitName: "G", value: 0.074 }];
    expect(extractUsdaMacros(wrongUnit).sodiumMg).toBeNull();
  });
});

describe("extractOffMacros", () => {
  it("reads 100g-basis fields and converts sodium from grams to milligrams", () => {
    const macros = extractOffMacros(
      { proteins_100g: 12, carbohydrates_100g: 5, fat_100g: 1.2, sodium_100g: 0.6 },
      "100g"
    );
    expect(macros.proteinG).toBe(12);
    expect(macros.carbsG).toBe(5);
    expect(macros.fatG).toBe(1.2);
    expect(macros.sodiumMg).toBe(600);
  });

  it("reads serving-basis fields when the result used a serving size", () => {
    const macros = extractOffMacros(
      { proteins_serving: 8, fiber_serving: 2, sugars_serving: 3 },
      "serving"
    );
    expect(macros.proteinG).toBe(8);
    expect(macros.fiberG).toBe(2);
    expect(macros.sugarG).toBe(3);
    expect(macros.carbsG).toBeNull();
  });

  it("does not mix the two bases", () => {
    const macros = extractOffMacros({ proteins_100g: 12, proteins_serving: 4 }, "serving");
    expect(macros.proteinG).toBe(4);
  });
});

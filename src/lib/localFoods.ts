import type { FoodResult } from "@/features/food-search/types";

// A curated set of common Nigerian and wider West/East African dishes.
// General food databases (USDA, Open Food Facts) have poor coverage of
// these, so we keep our own small dataset and merge it into search results.
//
// Calorie AND macro (protein/carbs/fat) figures are reasonable estimates
// for a typical home-cooked serving (as-prepared, including oil where
// relevant) based on each dish's known ingredients and standard
// macronutrient energy values (protein/carbs ~4 kcal/g, fat ~9 kcal/g) —
// not lab-measured, not sourced from a nutrition database, and not
// personalized to any specific recipe or household. Treat these as
// estimates for everyday tracking, not as a basis for medical or clinical
// nutrition decisions. Fiber/sugar/sodium are left null here (unknown)
// rather than guessed; USDA/Open Food Facts results carry those when that
// provider reports them.
export const LOCAL_FOODS: FoodResult[] = [
  { id: "jollof-rice", source: "local", name: "Jollof Rice", caloriesPerUnit: 200, unitLabel: "100 g", proteinG: 4, carbsG: 30, fatG: 7, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "ofada-rice-stew", source: "local", name: "Ofada Rice & Ayamase Stew", caloriesPerUnit: 230, unitLabel: "100 g", proteinG: 5, carbsG: 28, fatG: 10, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "jollof-spaghetti", source: "local", name: "Jollof Spaghetti", caloriesPerUnit: 180, unitLabel: "100 g", proteinG: 4, carbsG: 27, fatG: 6, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "egusi-soup", source: "local", name: "Egusi Soup", caloriesPerUnit: 250, unitLabel: "100 g", proteinG: 10, carbsG: 7, fatG: 20, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "efo-riro", source: "local", name: "Efo Riro", caloriesPerUnit: 120, unitLabel: "100 g", proteinG: 5, carbsG: 5, fatG: 9, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "ogbono-soup", source: "local", name: "Ogbono Soup", caloriesPerUnit: 200, unitLabel: "100 g", proteinG: 8, carbsG: 8, fatG: 15, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "okra-soup", source: "local", name: "Okra Soup", caloriesPerUnit: 110, unitLabel: "100 g", proteinG: 5, carbsG: 6, fatG: 7, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "bitterleaf-soup", source: "local", name: "Bitterleaf Soup (Ofe Onugbu)", caloriesPerUnit: 130, unitLabel: "100 g", proteinG: 7, carbsG: 5, fatG: 9, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "banga-soup", source: "local", name: "Banga Soup", caloriesPerUnit: 220, unitLabel: "100 g", proteinG: 6, carbsG: 6, fatG: 19, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "pepper-soup", source: "local", name: "Pepper Soup", caloriesPerUnit: 70, unitLabel: "100 g", proteinG: 8, carbsG: 2, fatG: 3, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "pounded-yam", source: "local", name: "Pounded Yam", caloriesPerUnit: 120, unitLabel: "100 g", proteinG: 1, carbsG: 28, fatG: 0.2, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "amala", source: "local", name: "Amala", caloriesPerUnit: 110, unitLabel: "100 g", proteinG: 1.5, carbsG: 25, fatG: 0.3, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "fufu", source: "local", name: "Fufu (Cassava)", caloriesPerUnit: 150, unitLabel: "100 g", proteinG: 1, carbsG: 35, fatG: 0.3, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "eba-garri", source: "local", name: "Eba (Garri)", caloriesPerUnit: 110, unitLabel: "100 g", proteinG: 1, carbsG: 26, fatG: 0.2, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "semovita", source: "local", name: "Semovita / Semo", caloriesPerUnit: 115, unitLabel: "100 g", proteinG: 3, carbsG: 24, fatG: 0.5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "yam-porridge", source: "local", name: "Yam Porridge (Asaro)", caloriesPerUnit: 150, unitLabel: "100 g", proteinG: 3, carbsG: 24, fatG: 5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "beans-porridge", source: "local", name: "Beans Porridge (Ewa Aganyin)", caloriesPerUnit: 140, unitLabel: "100 g", proteinG: 9, carbsG: 18, fatG: 4, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "moin-moin", source: "local", name: "Moin Moin", caloriesPerUnit: 180, unitLabel: "100 g", proteinG: 10, carbsG: 12, fatG: 10, fiberG: null, sugarG: null, sodiumMg: null },
  // Akara / Kosai / Puff Puff were stored with per-100 g values under a
  // "1 piece" label (330 kcal for a 40 g fritter = 825 kcal/100 g, which is
  // impossible). Per-piece values below are per-100 g figures scaled to the
  // stated piece weight. Akara: fried in vegetable oil, ~220 kcal, 12.1 g
  // protein, 23.8 g carbs, 8.5 g fat per 100 g. Kosai: fried in palm oil,
  // ~275 kcal, 13.1 g protein, 25.5 g carbs, 13.5 g fat per 100 g (both as
  // published on fitnigerian.com, which appears to cite the Nigerian food
  // composition table). Puff Puff: ~300 kcal/100 g estimate, consistent with
  // recipe-based estimates of ~90 kcal per ball. Still estimates: oil uptake
  // and piece size vary.
  { id: "akara", source: "local", name: "Akara (Bean Cakes)", caloriesPerUnit: 88, unitLabel: "1 piece (40g)", proteinG: 4.8, carbsG: 9.5, fatG: 3.4, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "suya", source: "local", name: "Suya", caloriesPerUnit: 250, unitLabel: "100 g", proteinG: 25, carbsG: 4, fatG: 14, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "nkwobi", source: "local", name: "Nkwobi", caloriesPerUnit: 280, unitLabel: "100 g", proteinG: 15, carbsG: 4, fatG: 22, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "isi-ewu", source: "local", name: "Isi Ewu", caloriesPerUnit: 250, unitLabel: "100 g", proteinG: 18, carbsG: 3, fatG: 18, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "abacha", source: "local", name: "Abacha (African Salad)", caloriesPerUnit: 180, unitLabel: "100 g", proteinG: 5, carbsG: 20, fatG: 9, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "dodo", source: "local", name: "Fried Plantain (Dodo)", caloriesPerUnit: 250, unitLabel: "100 g", proteinG: 1, carbsG: 35, fatG: 12, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "boiled-plantain", source: "local", name: "Boiled Plantain", caloriesPerUnit: 120, unitLabel: "100 g", proteinG: 1, carbsG: 29, fatG: 0.3, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "kelewele", source: "local", name: "Kelewele (Spiced Fried Plantain)", caloriesPerUnit: 260, unitLabel: "100 g", proteinG: 1.5, carbsG: 36, fatG: 12, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "chin-chin", source: "local", name: "Chin Chin", caloriesPerUnit: 450, unitLabel: "100 g", proteinG: 7, carbsG: 55, fatG: 22, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "puff-puff", source: "local", name: "Puff Puff", caloriesPerUnit: 90, unitLabel: "1 piece (30g)", proteinG: 1.2, carbsG: 12.6, fatG: 3.9, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "meat-pie", source: "local", name: "Nigerian Meat Pie", caloriesPerUnit: 350, unitLabel: "1 piece (150g)", proteinG: 9, carbsG: 40, fatG: 17, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "fried-rice-naija", source: "local", name: "Nigerian Fried Rice", caloriesPerUnit: 190, unitLabel: "100 g", proteinG: 4, carbsG: 27, fatG: 7, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "waakye", source: "local", name: "Waakye", caloriesPerUnit: 180, unitLabel: "100 g", proteinG: 7, carbsG: 30, fatG: 3, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "injera", source: "local", name: "Injera", caloriesPerUnit: 85, unitLabel: "100 g", proteinG: 3, carbsG: 17, fatG: 0.5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "ugali", source: "local", name: "Ugali", caloriesPerUnit: 120, unitLabel: "100 g", proteinG: 2, carbsG: 27, fatG: 0.5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "jollof-couscous", source: "local", name: "Couscous", caloriesPerUnit: 165, unitLabel: "100 g", proteinG: 5, carbsG: 35, fatG: 0.5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "zobo", source: "local", name: "Zobo Drink", caloriesPerUnit: 45, unitLabel: "100 g", proteinG: 0.2, carbsG: 11, fatG: 0, fiberG: null, sugarG: null, sodiumMg: null },

  // Igbo
  { id: "ofe-nsala", source: "local", name: "Nsala Soup (White Soup)", caloriesPerUnit: 180, unitLabel: "100 g", proteinG: 10, carbsG: 4, fatG: 14, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "ofe-owerri", source: "local", name: "Ofe Owerri", caloriesPerUnit: 210, unitLabel: "100 g", proteinG: 9, carbsG: 6, fatG: 16, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "oha-soup", source: "local", name: "Oha Soup (Ofe Oha)", caloriesPerUnit: 190, unitLabel: "100 g", proteinG: 8, carbsG: 6, fatG: 15, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "ofe-akwu", source: "local", name: "Ofe Akwu (Palm Fruit Soup)", caloriesPerUnit: 230, unitLabel: "100 g", proteinG: 6, carbsG: 6, fatG: 20, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "ukwa", source: "local", name: "Ukwa (Breadfruit Porridge)", caloriesPerUnit: 160, unitLabel: "100 g", proteinG: 6, carbsG: 24, fatG: 4, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "ugba", source: "local", name: "Ugba (Ukpaka) Salad", caloriesPerUnit: 220, unitLabel: "100 g", proteinG: 7, carbsG: 8, fatG: 18, fiberG: null, sugarG: null, sodiumMg: null },

  // Yoruba
  { id: "ewedu", source: "local", name: "Ewedu Soup", caloriesPerUnit: 60, unitLabel: "100 g", proteinG: 3, carbsG: 6, fatG: 2.5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "gbegiri", source: "local", name: "Gbegiri Soup", caloriesPerUnit: 140, unitLabel: "100 g", proteinG: 8, carbsG: 12, fatG: 6, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "ekuru", source: "local", name: "Ekuru", caloriesPerUnit: 150, unitLabel: "100 g", proteinG: 9, carbsG: 14, fatG: 6, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "asun", source: "local", name: "Asun (Spicy Grilled Goat)", caloriesPerUnit: 270, unitLabel: "100 g", proteinG: 24, carbsG: 2, fatG: 18, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "obe-ata", source: "local", name: "Obe Ata (Stew)", caloriesPerUnit: 210, unitLabel: "100 g", proteinG: 5, carbsG: 8, fatG: 17, fiberG: null, sugarG: null, sodiumMg: null },

  // Hausa
  { id: "tuwo-shinkafa", source: "local", name: "Tuwo Shinkafa", caloriesPerUnit: 130, unitLabel: "100 g", proteinG: 2, carbsG: 29, fatG: 0.5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "tuwo-masara", source: "local", name: "Tuwo Masara", caloriesPerUnit: 140, unitLabel: "100 g", proteinG: 3, carbsG: 29, fatG: 1, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "miyan-kuka", source: "local", name: "Miyan Kuka (Baobab Soup)", caloriesPerUnit: 150, unitLabel: "100 g", proteinG: 6, carbsG: 8, fatG: 10, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "miyan-taushe", source: "local", name: "Miyan Taushe (Pumpkin Soup)", caloriesPerUnit: 180, unitLabel: "100 g", proteinG: 6, carbsG: 10, fatG: 13, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "dan-wake", source: "local", name: "Dan Wake", caloriesPerUnit: 160, unitLabel: "100 g", proteinG: 8, carbsG: 22, fatG: 4, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "kosai", source: "local", name: "Kosai", caloriesPerUnit: 110, unitLabel: "1 piece (40g)", proteinG: 5.2, carbsG: 10.2, fatG: 5.4, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "masa", source: "local", name: "Masa (Rice Cakes)", caloriesPerUnit: 90, unitLabel: "1 piece (30g)", proteinG: 2, carbsG: 17, fatG: 1.5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "kilishi", source: "local", name: "Kilishi (Spiced Dried Meat)", caloriesPerUnit: 350, unitLabel: "100 g", proteinG: 42, carbsG: 8, fatG: 16, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "fura-da-nono", source: "local", name: "Fura da Nono", caloriesPerUnit: 90, unitLabel: "100 g", proteinG: 4, carbsG: 13, fatG: 2, fiberG: null, sugarG: null, sodiumMg: null },

  // South-South (Edo, Efik/Ibibio, Ijaw) & Middle Belt
  { id: "usi", source: "local", name: "Usi (Starch)", caloriesPerUnit: 110, unitLabel: "100 g", proteinG: 1, carbsG: 26, fatG: 0.3, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "afang-soup", source: "local", name: "Afang Soup", caloriesPerUnit: 150, unitLabel: "100 g", proteinG: 8, carbsG: 5, fatG: 11, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "edikang-ikong", source: "local", name: "Edikang Ikong Soup", caloriesPerUnit: 140, unitLabel: "100 g", proteinG: 8, carbsG: 4, fatG: 10, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "atama-soup", source: "local", name: "Atama Soup", caloriesPerUnit: 170, unitLabel: "100 g", proteinG: 7, carbsG: 5, fatG: 13, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "fisherman-soup", source: "local", name: "Fisherman Soup", caloriesPerUnit: 140, unitLabel: "100 g", proteinG: 12, carbsG: 4, fatG: 8, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "acha", source: "local", name: "Acha (Hungry Rice) Porridge", caloriesPerUnit: 130, unitLabel: "100 g", proteinG: 3, carbsG: 26, fatG: 1, fiberG: null, sugarG: null, sodiumMg: null },

  // Pan-Nigerian snacks & drinks
  { id: "kunu", source: "local", name: "Kunu Drink", caloriesPerUnit: 55, unitLabel: "100 g", proteinG: 1, carbsG: 12, fatG: 0.5, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "kunun-aya", source: "local", name: "Kunun Aya (Tigernut Milk)", caloriesPerUnit: 65, unitLabel: "100 g", proteinG: 1.5, carbsG: 10, fatG: 2, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "chapman", source: "local", name: "Chapman (Cocktail)", caloriesPerUnit: 45, unitLabel: "100 g", proteinG: 0.1, carbsG: 11, fatG: 0, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "boli", source: "local", name: "Boli (Roasted Plantain)", caloriesPerUnit: 140, unitLabel: "100 g", proteinG: 1.3, carbsG: 33, fatG: 0.3, fiberG: null, sugarG: null, sodiumMg: null },
  { id: "gizdodo", source: "local", name: "Gizdodo (Gizzard & Dodo)", caloriesPerUnit: 280, unitLabel: "100 g", proteinG: 12, carbsG: 22, fatG: 16, fiberG: null, sugarG: null, sodiumMg: null },
];

export function searchLocalFoods(query: string): FoodResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return LOCAL_FOODS.filter((f) => f.name.toLowerCase().includes(q));
}

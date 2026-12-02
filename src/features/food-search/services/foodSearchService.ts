import type { FoodResult } from "@/features/food-search/types";

export interface FoodSearchResponse {
  results: FoodResult[];
  /** True when at least one outside food database failed or timed out. */
  degraded: boolean;
}

export async function searchFoods(query: string): Promise<FoodSearchResponse> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return { results: [], degraded: false };

  const response = await fetch(`/api/food-search?q=${encodeURIComponent(trimmed)}`);
  const data = (await response.json().catch(() => ({}))) as {
    results?: FoodResult[];
    degraded?: boolean;
    error?: string;
  };
  if (!response.ok) throw new Error(data.error ?? "Could not search foods. Please try again.");

  return { results: data.results ?? [], degraded: data.degraded === true };
}

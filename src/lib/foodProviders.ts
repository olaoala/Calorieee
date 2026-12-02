import {
  extractOffMacros,
  extractUsdaEnergy,
  extractUsdaMacros,
  type OffNutriments,
  type UsdaNutrient,
} from "@/lib/nutritionParsing";
import type { FoodResult } from "@/features/food-search/types";

// Each outside food database gets this long before we give up on it, so one
// slow provider can't hold the whole search hostage.
export const PROVIDER_TIMEOUT_MS = 6000;

export type ProviderStatus = "ok" | "error" | "timeout";

export interface ProviderResult {
  status: ProviderStatus;
  results: FoodResult[];
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

function statusFromError(err: unknown): ProviderStatus {
  const name = (err as { name?: string })?.name;
  return name === "TimeoutError" || name === "AbortError" ? "timeout" : "error";
}

// ---------------- USDA FoodData Central ----------------

interface UsdaFood {
  fdcId: number;
  description: string;
  dataType?: string;
  brandOwner?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients?: UsdaNutrient[];
}

export function mapUsdaFood(f: UsdaFood): FoodResult | null {
  const nutrients = f.foodNutrients ?? [];
  const energy = extractUsdaEnergy(nutrients);
  if (energy === null) return null;

  const isBranded = f.dataType === "Branded";
  const unitLabel =
    isBranded && f.servingSize && f.servingSizeUnit ? `${f.servingSize}${f.servingSizeUnit}` : "100 g";

  return {
    id: String(f.fdcId),
    source: "usda",
    name: f.description,
    brand: f.brandOwner,
    caloriesPerUnit: energy,
    unitLabel,
    ...extractUsdaMacros(nutrients),
  };
}

export async function searchUsda(
  query: string,
  apiKey: string,
  fetchImpl: FetchLike = fetch,
  timeoutMs = PROVIDER_TIMEOUT_MS,
): Promise<ProviderResult> {
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(
    query,
  )}&pageSize=8&api_key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
    if (!res.ok) {
      console.error(`food-search: USDA returned ${res.status}`);
      return { status: "error", results: [] };
    }
    const data = (await res.json()) as { foods?: UsdaFood[] };
    return {
      status: "ok",
      results: (data.foods ?? []).map(mapUsdaFood).filter((f): f is FoodResult => f !== null),
    };
  } catch (err) {
    console.error(`food-search: USDA failed: ${String(err)}`);
    return { status: statusFromError(err), results: [] };
  }
}

// ---------------- Open Food Facts ----------------
// The legacy /cgi/search.pl endpoint stopped answering our server, so we use
// Open Food Facts' search service to find product codes, then read each
// product's nutrition from the product API (the search index has no
// nutriments).

const OFF_USER_AGENT = "Calorieee/1.0 (https://mycaloriees.netlify.app)";
const OFF_PRODUCT_FIELDS = "code,product_name,generic_name,brands,serving_size,nutriments";

interface OffProduct {
  code?: string;
  product_name?: string;
  generic_name?: string;
  brands?: string;
  serving_size?: string;
  nutriments?: OffNutriments;
}

export function mapOffProduct(p: OffProduct): FoodResult | null {
  const name = p.product_name || p.generic_name;
  if (!name || !p.code) return null;

  const nutriments = p.nutriments ?? {};
  const kcalServing = nutriments["energy-kcal_serving"];
  const kcal100 = nutriments["energy-kcal_100g"];
  const brand = p.brands?.split(",")[0]?.trim() || undefined;

  if (typeof kcalServing === "number" && p.serving_size) {
    return {
      id: p.code,
      source: "off",
      name,
      brand,
      caloriesPerUnit: kcalServing,
      unitLabel: `1 serving (${p.serving_size})`,
      ...extractOffMacros(nutriments, "serving"),
    };
  }
  if (typeof kcal100 === "number") {
    return {
      id: p.code,
      source: "off",
      name,
      brand,
      caloriesPerUnit: kcal100,
      unitLabel: "100 g",
      ...extractOffMacros(nutriments, "100g"),
    };
  }
  return null;
}

export async function searchOff(
  query: string,
  fetchImpl: FetchLike = fetch,
  timeoutMs = PROVIDER_TIMEOUT_MS,
): Promise<ProviderResult> {
  const signal = AbortSignal.timeout(timeoutMs);
  const headers = { "User-Agent": OFF_USER_AGENT };
  try {
    const searchUrl = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(
      query,
    )}&page_size=6&fields=code`;
    const res = await fetchImpl(searchUrl, { signal, headers, cache: "no-store" });
    if (!res.ok) {
      console.error(`food-search: Open Food Facts search returned ${res.status}`);
      return { status: "error", results: [] };
    }
    const data = (await res.json()) as { hits?: { code?: string }[] };
    const codes = [...new Set((data.hits ?? []).map((h) => h.code).filter((c): c is string => !!c))];

    const products = await Promise.all(
      codes.map(async (code) => {
        try {
          const r = await fetchImpl(
            `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}?fields=${OFF_PRODUCT_FIELDS}`,
            { signal, headers, cache: "no-store" },
          );
          if (!r.ok) return null;
          const body = (await r.json()) as { product?: OffProduct };
          return body.product ? mapOffProduct({ ...body.product, code: body.product.code ?? code }) : null;
        } catch {
          return null;
        }
      }),
    );
    return { status: "ok", results: products.filter((p): p is FoodResult => p !== null) };
  } catch (err) {
    console.error(`food-search: Open Food Facts failed: ${String(err)}`);
    return { status: statusFromError(err), results: [] };
  }
}

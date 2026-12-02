import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { searchOff, searchUsda } from "@/lib/foodProviders";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const usdaBanana = {
  foods: [
    {
      fdcId: 1,
      description: "Banana, raw",
      foodNutrients: [
        { nutrientName: "Energy", unitName: "KCAL", value: 89 },
        { nutrientName: "Protein", unitName: "G", value: 1.1 },
      ],
    },
  ],
};

const offNutella = {
  product: {
    code: "80177173",
    product_name: "Nutella",
    brands: "Ferrero, Nutella",
    serving_size: "15 g",
    nutriments: { "energy-kcal_100g": 539, "energy-kcal_serving": 80.8, proteins_100g: 6.3, proteins_serving: 0.9 },
  },
};

describe("USDA provider", () => {
  it("maps foods with energy", async () => {
    const r = await searchUsda("banana", "key", async () => json(usdaBanana));
    expect(r.status).toBe("ok");
    expect(r.results[0]).toMatchObject({ source: "usda", name: "Banana, raw", caloriesPerUnit: 89 });
  });

  it("reports an error instead of pretending there are no foods", async () => {
    const r = await searchUsda("banana", "key", async () => json({}, 503));
    expect(r).toEqual({ status: "error", results: [] });
  });

  it("gives up after the timeout and says so", async () => {
    const hang = (_url: string, init?: RequestInit) =>
      new Promise<Response>((_, reject) =>
        init?.signal?.addEventListener("abort", () => reject(init.signal!.reason)),
      );
    const r = await searchUsda("banana", "key", hang, 20);
    expect(r.status).toBe("timeout");
  });
});

describe("Open Food Facts provider", () => {
  it("finds codes with search, then reads nutrition from the product API", async () => {
    const calls: string[] = [];
    const fetchImpl = async (url: string) => {
      calls.push(url);
      if (url.startsWith("https://search.openfoodfacts.org/")) return json({ hits: [{ code: "80177173" }, { code: "80177173" }] });
      return json(offNutella);
    };
    const r = await searchOff("nutella", fetchImpl);
    expect(r.status).toBe("ok");
    expect(r.results).toHaveLength(1); // duplicate codes fetched once
    expect(r.results[0]).toMatchObject({
      id: "80177173",
      source: "off",
      name: "Nutella",
      brand: "Ferrero",
      caloriesPerUnit: 80.8,
      unitLabel: "1 serving (15 g)",
    });
    expect(calls.some((u) => u.includes("cgi/search.pl"))).toBe(false);
  });

  it("reports an error when the search service is down", async () => {
    const r = await searchOff("nutella", async () => json({}, 502));
    expect(r).toEqual({ status: "error", results: [] });
  });

  it("skips a product whose details fail, keeping the rest", async () => {
    const fetchImpl = async (url: string) => {
      if (url.startsWith("https://search.openfoodfacts.org/")) return json({ hits: [{ code: "1" }, { code: "80177173" }] });
      if (url.includes("/product/1?")) return json({}, 500);
      return json(offNutella);
    };
    const r = await searchOff("nutella", fetchImpl);
    expect(r.status).toBe("ok");
    expect(r.results.map((x) => x.id)).toEqual(["80177173"]);
  });
});

describe("GET /api/food-search", () => {
  afterEach(() => vi.unstubAllGlobals());

  async function call(q: string) {
    const { GET } = await import("@/app/api/food-search/route");
    const res = await GET(new NextRequest(`https://example.test/api/food-search?q=${encodeURIComponent(q)}`));
    return { status: res.status, cache: res.headers.get("cache-control"), body: await res.json() };
  }

  it("rejects overly long search terms without calling the providers", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const r = await call("x".repeat(81));
    expect(r.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("flags a degraded answer and does not cache it when a provider fails", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("nal.usda.gov") ? json(usdaBanana) : json({}, 503),
    );
    const r = await call("banana");
    expect(r.body.degraded).toBe(true);
    expect(r.body.providers).toEqual({ usda: "ok", off: "error" });
    expect(r.body.results.some((x: { source: string }) => x.source === "usda")).toBe(true);
    expect(r.cache).toBe("no-store");
  });

  it("never caches answers, so each search term gets its own results", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.includes("nal.usda.gov")) return json(usdaBanana);
      if (url.startsWith("https://search.openfoodfacts.org/")) return json({ hits: [] });
      return json({});
    });
    const r = await call("banana");
    expect(r.body.degraded).toBe(false);
    expect(r.cache).toBe("no-store");
  });
});

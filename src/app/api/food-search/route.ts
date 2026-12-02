import { NextRequest, NextResponse } from "next/server";
import { searchLocalFoods } from "@/lib/localFoods";
import { mergeFoodResults } from "@/lib/foodSearch";
import { searchOff, searchUsda } from "@/lib/foodProviders";

const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 80;

// Combines two free food databases so we get good coverage of both
// generic/whole foods (USDA FoodData Central) and packaged/branded
// products (Open Food Facts), plus a curated list of Nigerian and
// African dishes that those databases barely cover.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (q.length < MIN_QUERY_LENGTH) {
    return NextResponse.json({ results: [], providers: {}, degraded: false });
  }
  if (q.length > MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { error: `Search terms must be ${MAX_QUERY_LENGTH} characters or fewer.` },
      { status: 400 },
    );
  }

  const local = searchLocalFoods(q);
  const [usda, off] = await Promise.all([
    searchUsda(q, process.env.FDC_API_KEY || "DEMO_KEY"),
    searchOff(q),
  ]);

  // Local dishes lead; exact duplicates across sources are removed.
  const results = mergeFoodResults(local.slice(0, 8), usda.results.slice(0, 6), off.results.slice(0, 6), 20);
  const degraded = usda.status !== "ok" || off.status !== "ok";

  return NextResponse.json(
    { results, providers: { usda: usda.status, off: off.status }, degraded },
    {
      // Healthy answers are cached briefly at Netlify's edge, which cuts repeat
      // calls to the free provider APIs. Degraded answers are never cached.
      headers: degraded
        ? { "Cache-Control": "no-store" }
        : { "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
    },
  );
}

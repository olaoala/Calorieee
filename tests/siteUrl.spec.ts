import { describe, expect, it } from "vitest";
import { getSiteUrl } from "@/lib/siteUrl";

describe("getSiteUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL and strips a trailing slash", () => {
    expect(getSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://app.example.com/", URL: "https://x.netlify.app" })).toBe(
      "https://app.example.com",
    );
  });

  it("uses Netlify's URL when no site URL is configured", () => {
    expect(getSiteUrl({ URL: "https://mycaloriees.netlify.app" })).toBe("https://mycaloriees.netlify.app");
  });

  it("uses VERCEL_URL when on Vercel", () => {
    expect(getSiteUrl({ VERCEL_URL: "calories.vercel.app" })).toBe("https://calories.vercel.app");
  });

  it("falls back to localhost only when nothing is set", () => {
    expect(getSiteUrl({})).toBe("http://localhost:3000");
  });
});

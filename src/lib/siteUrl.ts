/**
 * The public URL used in auth emails (sign-up confirmation, password reset).
 *
 * Order: an explicit NEXT_PUBLIC_SITE_URL, then the host's own URL
 * (Netlify sets URL for the production site, Vercel sets VERCEL_URL),
 * and only then localhost for local development.
 */
export function getSiteUrl(env: Record<string, string | undefined> = process.env): string {
  const configured = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");

  const netlifyUrl = env.URL?.trim();
  if (netlifyUrl) return netlifyUrl.replace(/\/$/, "");

  const vercelUrl = env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl}`;

  return "http://localhost:3000";
}

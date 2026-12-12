/**
 * The site's public origin — the single source for canonical URLs, Open Graph
 * URLs, the sitemap, robots.txt, llms.txt and JSON-LD.
 *
 * Resolution order:
 *  1. NEXT_PUBLIC_SITE_URL — set this in Vercel once a custom domain is live.
 *  2. Vercel's production domain (exposed automatically on every build). When a
 *     custom domain is attached and marked as the production domain, this
 *     switches to it on the next deploy with no code change.
 *  3. The current production host as a last-resort fallback.
 *
 * Never hard-code a domain this deployment doesn't actually serve: canonical
 * tags pointing at another host tell search engines to index that host instead.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit;

  const vercelProd =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) return `https://${vercelProd}`;

  return "https://next-chapter-travel.vercel.app";
}

export const SITE_URL = resolveSiteUrl().replace(/\/+$/, "");

/** Public contact inbox, used anywhere the site needs to hand a traveler off to email. */
export const CONTACT_EMAIL = "nextchaptertravel26@gmail.com";

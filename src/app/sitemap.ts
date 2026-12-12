import type { MetadataRoute } from "next";
import { SITE_URL as BASE_URL } from "@/lib/site";
import { experiences } from "@/lib/data";
import { guides } from "@/components/content-guides";
import { articles } from "@/components/content-articles";

const routes = [
  "/",
  "/about",
  "/team",
  "/experiences",
  "/how-it-works",
  "/join",
  "/plan-your-trip",
  "/testimonials",
  "/stories",
  "/resources",
  "/faq",
  "/terms",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const staticPages: MetadataRoute.Sitemap = routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified,
    changeFrequency: "monthly",
    priority: route === "/" ? 1 : route === "/plan-your-trip" ? 0.9 : 0.7,
  }));

  // Detail pages are statically generated from the same data the index pages
  // render, so the sitemap can never list a slug that 404s.
  const detailPages: MetadataRoute.Sitemap = [
    ...experiences.map((e) => `/experiences/${e.slug}`),
    ...guides.map((g) => `/guides/${g.slug}`),
    ...articles.map((a) => `/stories/${a.slug}`),
  ].map((path) => ({
    url: `${BASE_URL}${path}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticPages, ...detailPages];
}

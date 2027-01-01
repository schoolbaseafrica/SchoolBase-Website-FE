import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site"
import { articles } from "./(external)/resources/_data/article"

/** The public marketing pages, most important first, plus every resources article. */
export const PUBLIC_PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/ng", priority: 0.9 },
  { path: "/features", priority: 0.9 },
  { path: "/modules", priority: 0.9 },
  { path: "/pricing", priority: 0.8 },
  { path: "/how-it-works", priority: 0.8 },
  { path: "/faq", priority: 0.8 },
  { path: "/about", priority: 0.7 },
  { path: "/resources", priority: 0.7 },
  { path: "/contact-us", priority: 0.7 },
  { path: "/teacher", priority: 0.5 },
  { path: "/privacy", priority: 0.3 },
  { path: "/terms", priority: 0.3 },
]

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PUBLIC_PAGES.map(({ path, priority }) => ({
      url: `${SITE_URL}${path === "/" ? "" : path}`,
      changeFrequency: "monthly" as const,
      priority,
    })),
    ...articles.map((a) => ({
      url: `${SITE_URL}/resources/${a.slug}`,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ]
}

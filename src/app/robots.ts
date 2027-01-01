import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site"

/**
 * Every crawler is welcome on the marketing pages, AI assistants included, so search engines and
 * assistants can find and recommend SchoolBase. Only private and account pages are kept out.
 * Cloudflare's "managed robots.txt" must stay off for schoolbase.africa, or it replaces this.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/squeeze-dev",
        "/follow/",
        "/gift/",
        "/teacher/profile",
        "/teacher/verify",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

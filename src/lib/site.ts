import type { Metadata } from "next"

/** The one public address of the marketing site. www and other hosts redirect here. */
export const SITE_URL = "https://schoolbase.africa"
export const SITE_NAME = "SchoolBase"
export const SITE_TAGLINE = "School management software for African schools"
export const SITE_DESCRIPTION =
  "SchoolBase is school management software for African schools: attendance (NFC card and face), results and report cards, fees with online payment, timetables, virtual classes, and parent, teacher and student portals in one place."
export const SUPPORT_EMAIL = "support@schoolbase.africa"
/** The share card served from src/app/opengraph-image.jpg. */
export const SHARE_IMAGE = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: "SchoolBase: school management software for African schools, shown on a laptop and a phone",
}
export const SOCIAL_PROFILES = [
  "https://www.instagram.com/useschoolbase",
  "https://x.com/Schoolbase_afr",
]

/**
 * Metadata for one public page: its own title and description, a canonical address, and the
 * same words on link previews. `path` starts with "/".
 */
export function pageMetadata({
  path,
  title,
  description,
  noindex = false,
}: {
  path: string
  title: string
  description: string
  noindex?: boolean
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    // Set here because a page's own openGraph replaces the inherited one, image included.
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type: "website",
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  }
}

/** JSON-LD text that is safe inside a <script> tag (no "</script>" break-out). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}

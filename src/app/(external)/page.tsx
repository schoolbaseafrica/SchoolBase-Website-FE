import HomePage from "./home-page"
import { HOME_FILM_YOUTUBE_ID, youtubeEmbedUrl } from "./_lib/marketing-videos"
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  SOCIAL_PROFILES,
  SUPPORT_EMAIL,
  jsonLd,
  pageMetadata,
} from "@/lib/site"

export const metadata = {
  ...pageMetadata({
    path: "/",
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  }),
  // The home page's title stands alone, without the " | SchoolBase" suffix.
  title: { absolute: `${SITE_NAME}: ${SITE_TAGLINE}` },
}

/** Tells search engines and AI assistants who SchoolBase is and what the product does. */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icons/android-chrome-512x512.png`,
      email: SUPPORT_EMAIL,
      sameAs: SOCIAL_PROFILES,
      areaServed: { "@type": "Place", name: "Africa" },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      url: SITE_URL,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web, Android",
      publisher: { "@id": `${SITE_URL}/#organization` },
      featureList: [
        "Student and staff attendance with NFC cards and face check-in",
        "Results computation, report cards and class broadsheets",
        "School fees, discounts and online payment",
        "Class timetables",
        "Virtual classes and meetings",
        "Parent, teacher and student portals",
        "School gate check-in and pickup",
        "Public school website",
        "AI assistant for report remarks and lesson notes",
      ],
    },
    {
      "@type": "VideoObject",
      "@id": `${SITE_URL}/#video-90-seconds`,
      name: "SchoolBase in 90 seconds",
      description:
        "A school running on SchoolBase: gate check-in by card or face, results and report cards, school fees paid online, timetables and live classes, parent, teacher and student portals, and the optional AI assistant.",
      thumbnailUrl: `${SITE_URL}/assets/videos/schoolbase-in-90-seconds.jpg`,
      embedUrl: youtubeEmbedUrl(HOME_FILM_YOUTUBE_ID),
      url: `https://www.youtube.com/watch?v=${HOME_FILM_YOUTUBE_ID}`,
      uploadDate: "2027-01-02",
      duration: "PT1M34S",
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />
      <HomePage />
    </>
  )
}

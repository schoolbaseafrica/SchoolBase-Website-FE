// Short films shown on the Features page. Covers live in public/assets/videos/<slug>.jpg.
// A film on YouTube plays from there (youtubeId); one not yet uploaded plays its own
// public/assets/videos/<slug>.{mp4,vtt} until its id is added here.
export interface MarketingVideo {
  slug: string
  title: string
  blurb: string
  /** ISO 8601 duration, for VideoObject data. */
  duration: string
  youtubeId?: string
}

export const VIDEO_DIR = "/assets/videos"
export const VIDEO_UPLOAD_DATE = "2027-01-02"

/** Standard embed address, for VideoObject embedUrl (the player itself uses youtube-nocookie.com). */
export const youtubeEmbedUrl = (id: string) => `https://www.youtube.com/embed/${id}`

/** The home page film, "SchoolBase in 90 seconds". */
export const HOME_FILM_YOUTUBE_ID = "Lr21fg5cjr8"

export const marketingVideos: MarketingVideo[] = [
  {
    slug: "schoolbase-results-day",
    title: "End-of-term results",
    blurb:
      "Teachers enter scores, SchoolBase works out totals, grades and positions, and you publish report cards in minutes.",
    duration: "PT48S",
    youtubeId: "ZNtYt6GKPz4",
  },
  {
    slug: "schoolbase-school-fees-online",
    title: "School fees, paid online",
    blurb:
      "Set fees once, give discounts, and let parents pay in full or in part, straight into your school's account.",
    duration: "PT42S",
    youtubeId: "A7A_bo9bVmc",
  },
  {
    slug: "schoolbase-safe-arrival-and-pickup",
    title: "Safe arrival and pickup",
    blurb:
      "Check-in by card or face, attendance on the parent's phone, and every pickup checked against the guardian list.",
    duration: "PT45S",
    youtubeId: "SvRoTFnkAI8",
  },
  {
    slug: "schoolbase-what-parents-see",
    title: "What parents see",
    blurb:
      "Results, attendance, timetable, assignments, meetings and fees, on the parent's own phone.",
    duration: "PT45S",
    youtubeId: "DXnquYUYpgw",
  },
  {
    slug: "schoolbase-ai-assistant",
    title: "The SchoolBase assistant",
    blurb:
      "Drafts remarks and lesson notes for teachers to approve. No pupil names go to the AI.",
    duration: "PT41S",
  },
]

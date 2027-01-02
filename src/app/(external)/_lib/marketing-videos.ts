// Short films shown on the Features page. Files live in public/assets/videos/<slug>.{mp4,jpg,vtt}.
export interface MarketingVideo {
  slug: string
  title: string
  blurb: string
  /** ISO 8601 duration, for VideoObject data. */
  duration: string
}

export const VIDEO_DIR = "/assets/videos"
export const VIDEO_UPLOAD_DATE = "2027-01-02"

export const marketingVideos: MarketingVideo[] = [
  {
    slug: "schoolbase-results-day",
    title: "End-of-term results",
    blurb:
      "Teachers enter scores, SchoolBase works out totals, grades and positions, and you publish report cards in minutes.",
    duration: "PT48S",
  },
  {
    slug: "schoolbase-school-fees-online",
    title: "School fees, paid online",
    blurb:
      "Set fees once, give discounts, and let parents pay in full or in part, straight into your school's account.",
    duration: "PT42S",
  },
  {
    slug: "schoolbase-safe-arrival-and-pickup",
    title: "Safe arrival and pickup",
    blurb:
      "Check-in by card or face, attendance on the parent's phone, and every pickup checked against the guardian list.",
    duration: "PT45S",
  },
  {
    slug: "schoolbase-what-parents-see",
    title: "What parents see",
    blurb:
      "Results, attendance, timetable, assignments, meetings and fees, on the parent's own phone.",
    duration: "PT45S",
  },
  {
    slug: "schoolbase-ai-assistant",
    title: "The SchoolBase assistant",
    blurb:
      "Drafts remarks and lesson notes for teachers to approve. No pupil names go to the AI.",
    duration: "PT41S",
  },
]

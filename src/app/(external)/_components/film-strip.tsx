"use client"

import { Play } from "lucide-react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import type { MarketingVideo } from "../_lib/marketing-videos"
import { VIDEO_DIR } from "../_lib/marketing-videos"

// A row of small film covers (one line on desktop, a swipe row on phones) that keeps
// the page short. A click opens the film in a pop-up; closing it unmounts the player,
// so the film stops. Nothing loads from YouTube until a film is opened.

/** "PT48S" -> "0:48", "PT1M34S" -> "1:34". */
const clock = (iso: string) => {
  const m = /PT(?:(\d+)M)?(?:(\d+)S)?/.exec(iso)
  const min = Number(m?.[1] ?? 0)
  const sec = Number(m?.[2] ?? 0)
  return `${min}:${String(sec).padStart(2, "0")}`
}

const Player = ({ film }: { film: MarketingVideo }) =>
  film.youtubeId ? (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${film.youtubeId}?autoplay=1&rel=0&playsinline=1&cc_load_policy=1&cc_lang_pref=en`}
      title={film.title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      className="absolute inset-0 h-full w-full border-0"
    />
  ) : (
    <video
      controls
      autoPlay
      playsInline
      poster={`${VIDEO_DIR}/${film.slug}.jpg`}
      className="absolute inset-0 h-full w-full"
    >
      <source src={`${VIDEO_DIR}/${film.slug}.mp4`} type="video/mp4" />
      <track
        kind="captions"
        src={`${VIDEO_DIR}/${film.slug}.vtt`}
        srcLang="en"
        label="English"
        default
      />
    </video>
  )

const FilmStrip = ({ films }: { films: MarketingVideo[] }) => {
  // The film stays set while the pop-up animates closed; Radix unmounts the content
  // (and so the player) once it is closed.
  const [film, setFilm] = useState<MarketingVideo | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 lg:pb-0">
        {films.map((f) => (
          <li key={f.slug} className="w-[62%] shrink-0 snap-start sm:w-[38%] lg:w-auto">
            <button
              type="button"
              onClick={() => {
                setFilm(f)
                setIsOpen(true)
              }}
              aria-label={`Play: ${f.title}`}
              className="group block w-full cursor-pointer text-left"
            >
              <span className="relative block aspect-video overflow-hidden rounded-xl border border-[#f0e9ea] bg-[#fff8f8]">
                {/* eslint-disable-next-line @next/next/no-img-element -- small plain cover */}
                <img
                  src={`${VIDEO_DIR}/${f.slug}.jpg`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="bg-accent absolute top-1/2 left-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-md transition-transform group-hover:scale-110 group-focus-visible:scale-110">
                  <Play className="ml-0.5 size-4 fill-current" aria-hidden />
                </span>
                <span className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white">
                  {clock(f.duration)}
                </span>
              </span>
              <span className="group-hover:text-accent mt-3 block text-sm font-semibold text-[#2d2d2d]">
                {f.title}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent
          className="w-[calc(100%-2rem)] !max-w-4xl gap-0 overflow-hidden p-0"
          // Focus the pop-up, not the YouTube frame: keys pressed inside the frame
          // never reach the page, so Escape would not close it.
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            ;(e.currentTarget as HTMLElement).focus()
          }}
        >
          {film && (
            <>
              <div className="relative aspect-video w-full bg-black">
                <Player film={film} />
              </div>
              <div className="p-5">
                <DialogTitle className="text-lg font-semibold text-[#2d2d2d]">
                  {film.title}
                </DialogTitle>
                <DialogDescription className="mt-1 leading-7 text-[#666]">
                  {film.blurb}
                </DialogDescription>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

export default FilmStrip

"use client"

import { Play } from "lucide-react"
import { useState } from "react"

// A film that costs nothing until it is played. With a YouTube id it shows our own
// cover and loads YouTube (reduced-cookie address, captions on) only on click, so
// the viewer gets quality that suits their connection. Without one it plays the
// self-hosted file, for a film not yet on YouTube.
interface FilmProps {
  title: string
  poster: string
  youtubeId?: string
  /** Self-hosted fallback: mp4 path and WebVTT captions path. */
  src?: string
  captions?: string
  className?: string
}

const Film = ({ title, poster, youtubeId, src, captions, className = "" }: FilmProps) => {
  const [playing, setPlaying] = useState(false)
  const box = `relative aspect-video w-full bg-[#fff8f8] ${className}`

  if (!youtubeId)
    return (
      <video
        controls
        preload="none"
        playsInline
        poster={poster}
        className={`${box} h-auto`}
        aria-label={title}
      >
        {src && <source src={src} type="video/mp4" />}
        {captions && (
          <track kind="captions" src={captions} srcLang="en" label="English" />
        )}
      </video>
    )

  if (playing)
    return (
      <div className={box}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&playsinline=1&cc_load_policy=1&cc_lang_pref=en`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    )

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play: ${title}`}
      className={`${box} group block cursor-pointer overflow-hidden`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- plain cover; next/image adds nothing for one small jpg */}
      <img
        src={poster}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <span className="bg-accent absolute top-1/2 left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-lg transition-transform group-hover:scale-110 group-focus-visible:scale-110">
        <Play className="ml-1 size-7 fill-current" aria-hidden />
      </span>
    </button>
  )
}

export default Film

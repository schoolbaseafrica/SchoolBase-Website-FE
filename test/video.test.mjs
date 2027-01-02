// The home page's "SchoolBase in 90 seconds" film: it plays from YouTube after a click on
// our own cover, and search engines get VideoObject data pointing at YouTube and at a
// cover that exists, never at the removed self-hosted file.
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"

const base = "/assets/videos/schoolbase-in-90-seconds"
const list = readFileSync("src/app/(external)/_lib/marketing-videos.ts", "utf8")

test("the home film has a YouTube id and a cover; the old files are gone", () => {
  assert.match(list, /HOME_FILM_YOUTUBE_ID = "[\w-]{11}"/)
  assert.ok(existsSync(`public${base}.jpg`), `public${base}.jpg is missing`)
  for (const ext of [".mp4", ".vtt"])
    assert.ok(!existsSync(`public${base}${ext}`), `public${base}${ext} is no longer used`)
})

test("the home page shows it through Film with our cover", () => {
  const src = readFileSync("src/app/(external)/home-page.tsx", "utf8")
  assert.match(src, /<Film[\s\S]*youtubeId=\{HOME_FILM_YOUTUBE_ID\}/)
  assert.ok(src.includes(`poster="${base}.jpg"`), "home page must show the cover image")
  assert.ok(!src.includes(`${base}.mp4`), "home page must not point at the removed file")
})

test("VideoObject data points at YouTube and the cover, not the removed file", () => {
  const src = readFileSync("src/app/(external)/page.tsx", "utf8")
  assert.match(src, /"@type": "VideoObject"/)
  assert.match(src, /embedUrl: youtubeEmbedUrl\(HOME_FILM_YOUTUBE_ID\)/)
  assert.ok(src.includes(`${base}.jpg`))
  assert.ok(!src.includes(`${base}.mp4`))
})

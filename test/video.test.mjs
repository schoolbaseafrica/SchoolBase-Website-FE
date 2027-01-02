// The home page's "SchoolBase in 90 seconds" video: its files are served from
// public/, its captions are valid WebVTT, and search engines get VideoObject data
// pointing at files that exist.
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"

const base = "/assets/videos/schoolbase-in-90-seconds"

test("the video, its cover image and captions are in public/", () => {
  for (const ext of [".mp4", ".jpg", ".vtt"])
    assert.ok(existsSync(`public${base}${ext}`), `public${base}${ext} is missing`)
  assert.match(
    readFileSync(`public${base}.vtt`, "utf8"),
    /^WEBVTT\n/,
    "captions must be WebVTT"
  )
})

test("the home page plays it with captions and loads it only on play", () => {
  const src = readFileSync("src/app/(external)/home-page.tsx", "utf8")
  assert.ok(src.includes(`src="${base}.mp4"`), "home page must use the video")
  assert.ok(src.includes(`src="${base}.vtt"`), "home page must give it captions")
  assert.ok(src.includes(`poster="${base}.jpg"`), "home page must show the cover image")
  assert.match(src, /preload="none"/, "the 9 MB video must not download before play")
})

test("VideoObject data points at the served files", () => {
  const src = readFileSync("src/app/(external)/page.tsx", "utf8")
  assert.match(src, /"@type": "VideoObject"/)
  assert.ok(src.includes(`${base}.mp4`) && src.includes(`${base}.jpg`))
})

test("the video is H.264 that phones and Safari can play (not High 4:4:4)", () => {
  // avcC box: configurationVersion, then AVCProfileIndication. 66 Baseline,
  // 77 Main, 100 High play everywhere; 244 (High 4:4:4) does not play on most phones.
  const mp4 = readFileSync(`public${base}.mp4`)
  const at = mp4.indexOf("avcC")
  assert.ok(at > 0, "no H.264 track found")
  const profile = mp4[at + 5]
  assert.ok(
    [66, 77, 100].includes(profile),
    `H.264 profile ${profile}: re-encode with -pix_fmt yuv420p`
  )
})

// Features-page short films: every listed film has its video, cover and captions in
// public/, plays in H.264 that phones can play, loads only on play, and has VideoObject data.
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"

const list = readFileSync("src/app/(external)/_lib/marketing-videos.ts", "utf8")
const slugs = [...list.matchAll(/slug: "([^"]+)"/g)].map((m) => m[1])

test("five films are listed", () => assert.equal(slugs.length, 5))

for (const slug of slugs) {
  test(`${slug}: files are served, captions are WebVTT, H.264 profile plays on phones`, () => {
    const base = `public/assets/videos/${slug}`
    for (const ext of [".mp4", ".jpg", ".vtt"])
      assert.ok(existsSync(base + ext), `${base}${ext} is missing`)
    assert.match(readFileSync(`${base}.vtt`, "utf8"), /^WEBVTT\n/)
    const mp4 = readFileSync(`${base}.mp4`)
    const at = mp4.indexOf("avcC")
    assert.ok(at > 0, "no H.264 track")
    assert.ok(
      [66, 77, 100].includes(mp4[at + 5]),
      `profile ${mp4[at + 5]}: re-encode with -pix_fmt yuv420p`
    )
    assert.ok(
      mp4.indexOf("moov") < mp4.indexOf("mdat"),
      "moov after mdat: encode with -movflags +faststart"
    )
  })
}

test("the section loads films only on play, with captions and covers", () => {
  const src = readFileSync(
    "src/app/(external)/features/_components/feature-videos.tsx",
    "utf8"
  )
  assert.match(src, /preload="none"/)
  assert.match(src, /kind="captions"/)
  assert.match(src, /poster=\{/)
})

test("the features page shows the section and gives VideoObject data; the home page links to it", () => {
  const page = readFileSync("src/app/(external)/features/page.tsx", "utf8")
  assert.match(page, /<FeatureVideos \/>/)
  assert.match(page, /"@type": "VideoObject"/)
  assert.match(page, /marketingVideos\.map/)
  assert.ok(
    readFileSync("src/app/(external)/home-page.tsx", "utf8").includes(
      'href="/features#watch"'
    )
  )
  assert.ok(
    readFileSync(
      "src/app/(external)/features/_components/feature-videos.tsx",
      "utf8"
    ).includes('id="watch"')
  )
})

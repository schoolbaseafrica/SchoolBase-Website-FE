// Features-page short films: every film has its cover; a film on YouTube has an 11-character
// id and no leftover file in public/; a film not yet uploaded has its own video (H.264 that
// phones play) and captions. Films load only on play and have VideoObject data.
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"

const list = readFileSync("src/app/(external)/_lib/marketing-videos.ts", "utf8")
const films = [
  ...list.matchAll(
    /slug: "([^"]+)"[\s\S]*?duration: "[^"]+",(\s*youtubeId: "([^"]*)",)?/g
  ),
].map((m) => ({ slug: m[1], youtubeId: m[3] }))
const slugs = films.map((f) => f.slug)

test("five films are listed", () => assert.equal(slugs.length, 5))

for (const { slug, youtubeId } of films) {
  const base = `public/assets/videos/${slug}`
  test(`${slug}: has a cover`, () =>
    assert.ok(existsSync(`${base}.jpg`), `${base}.jpg is missing`))
  if (youtubeId) {
    test(`${slug}: plays from YouTube, no leftover file`, () => {
      assert.match(youtubeId, /^[\w-]{11}$/)
      for (const ext of [".mp4", ".vtt"])
        assert.ok(!existsSync(base + ext), `${base}${ext} is no longer used`)
    })
    continue
  }
  test(`${slug}: files are served, captions are WebVTT, H.264 profile plays on phones`, () => {
    for (const ext of [".mp4", ".vtt"])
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

test("films load only on play: YouTube after a click, own files with captions and no preload", () => {
  const film = readFileSync("src/app/(external)/_components/film.tsx", "utf8")
  assert.match(film, /useState\(false\)/)
  assert.match(film, /\{playing &&|if \(playing\)/)
  assert.match(film, /cc_load_policy=1/)
  assert.match(film, /preload="none"/)
  assert.match(film, /kind="captions"/)
  assert.match(film, /https:\/\/www\.youtube-nocookie\.com\/embed\/\$\{youtubeId\}/)
  assert.match(
    readFileSync("src/app/(external)/_lib/marketing-videos.ts", "utf8"),
    /https:\/\/www\.youtube\.com\/embed\/\$\{id\}/
  )
  const section = readFileSync(
    "src/app/(external)/features/_components/feature-videos.tsx",
    "utf8"
  )
  assert.match(section, /<Film/)
  assert.match(section, /youtubeId=\{v\.youtubeId\}/)
})

test("the features page shows the section and gives VideoObject data; the home page links to it", () => {
  const page = readFileSync("src/app/(external)/features/page.tsx", "utf8")
  assert.match(page, /<FeatureVideos \/>/)
  assert.match(page, /"@type": "VideoObject"/)
  assert.match(page, /marketingVideos\.map/)
  assert.match(page, /embedUrl: youtubeEmbedUrl\(v\.youtubeId\)/)
  assert.match(page, /contentUrl: `\$\{SITE_URL\}\$\{VIDEO_DIR\}/)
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

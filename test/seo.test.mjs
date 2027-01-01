// Search engines and AI assistants read the marketing pages' metadata, not our intentions.
// These checks read the source, so a later change cannot quietly bring back the faults found
// on 2027-01-01: a share link pointing at another website, every page titled
// "School Base | School Base", a loading-screen <h1> on every page, and AI crawlers turned away.
// Limit: they check the source, not the built pages; a page built without pageMetadata() but
// with hand-written metadata still passes the per-page check only if it names its path.
import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"

const read = (path) => readFileSync(path, "utf8")
const EXTERNAL = "src/app/(external)"

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else if (/\.(tsx?|jsx?)$/.test(name)) yield path
  }
}

test("the site's own address is the only one in its metadata", () => {
  assert.match(read("src/lib/site.ts"), /SITE_URL = "https:\/\/schoolbase\.africa"/)
  for (const path of files("src")) {
    const text = read(path)
    assert.doesNotMatch(text, /emerj\.net|borjigin/, `${path} names another website`)
  }
})

test("every page in the sitemap has its own title, description and canonical address", () => {
  const sitemap = read("src/app/sitemap.ts")
  const paths = [...sitemap.matchAll(/\{ path: "([^"]+)"/g)].map((m) => m[1])
  assert.ok(paths.length >= 10, "sitemap lists the public pages")
  for (const path of paths) {
    const page =
      path === "/"
        ? `${EXTERNAL}/page.tsx`
        : [`${EXTERNAL}${path}/page.tsx`, `src/app/(profiles)${path}/page.tsx`].find(
            existsSync
          )
    assert.ok(page, `no page file for ${path}`)
    const text = read(page)
    if (path === "/teacher") {
      assert.match(text, /export const metadata/, `${page} sets no metadata`)
      continue
    }
    assert.match(
      text,
      new RegExp(`pageMetadata\\(\\{\\s*path: "${path.replace(/\//g, "\\/")}"`),
      `${page} must call pageMetadata({ path: "${path}", ... })`
    )
  }
})

test("no shared layout gives every page the same title", () => {
  assert.doesNotMatch(read(`${EXTERNAL}/layout.tsx`), /title:/)
  assert.doesNotMatch(
    read("src/app/layout.tsx"),
    /canonical/,
    "a root canonical is inherited by every page"
  )
})

test("the loading screen, streamed into every page, has no <h1>", () => {
  assert.doesNotMatch(read("src/app/loading.tsx").replace(/\/\/.*$/gm, ""), /<h1/)
})

test("robots.txt lets search engines and AI assistants read the marketing pages", () => {
  const robots = read("src/app/robots.ts")
  assert.match(robots, /userAgent: "\*",\s*allow: "\/"/)
  assert.doesNotMatch(
    robots,
    /disallow: "\/"|"\/",\s*\]/,
    "the whole site must not be disallowed"
  )
  assert.doesNotMatch(robots, /GPTBot|ClaudeBot|Google-Extended|PerplexityBot/)
  assert.match(robots, /sitemap:/)
})

test("one spelling of the name on public pages: SchoolBase", () => {
  for (const path of files("src")) {
    if (path.includes("/admin/")) continue
    const text = read(path)
    assert.doesNotMatch(text, /School\s+Base\b/, `${path} spells it "School Base"`)
    assert.doesNotMatch(text, /\bSchoolbase\b(?!_afr)/, `${path} spells it "Schoolbase"`)
  }
})

test("llms.txt and the share card exist", () => {
  assert.match(read("public/llms.txt"), /^# SchoolBase\n\n> /)
  assert.ok(existsSync("src/app/opengraph-image.jpg"))
  assert.ok(existsSync("src/app/twitter-image.jpg"))
})

test("only /ng pages say Nigeria in place of Africa", () => {
  for (const path of [
    "src/components/Footer.tsx",
    `${EXTERNAL}/_components/home-hero.tsx`,
  ]) {
    // "includes('ng')" matched any address with those letters, e.g. /resources/...tracking...
    assert.doesNotMatch(read(path), /pathname\?\.includes\("ng"\)/, path)
  }
})

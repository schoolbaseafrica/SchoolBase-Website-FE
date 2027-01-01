// Moving decoration must stop for visitors who ask their device for reduced motion
// (vestibular disorders, migraines). Reads globals.css, so no browser is needed.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

test("the section waves stand still under prefers-reduced-motion", () => {
  const css = readFileSync("src/app/globals.css", "utf8")
  const block =
    css.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g) ?? []
  assert.ok(
    block.some((b) => /\.site-wave-layer\s*\{\s*animation:\s*none/.test(b)),
    "globals.css needs .site-wave-layer { animation: none } inside prefers-reduced-motion"
  )
})

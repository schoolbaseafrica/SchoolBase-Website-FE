// Pricing questions open on click like the FAQ page, and every answer still reaches
// search engines through FAQPage data (closed answers are not in the page itself).
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

const page = readFileSync("src/app/(external)/pricing/page.tsx", "utf8")

test("pricing questions are a click-to-open accordion", () => {
  assert.match(page, /<Accordion[\s\S]*type="single"[\s\S]*collapsible/)
  assert.match(page, /<AccordionTrigger/)
  assert.match(page, /<AccordionContent/)
})

test("every pricing question and answer is in the FAQPage data", () => {
  assert.match(page, /"@type": "FAQPage"/)
  assert.match(page, /mainEntity: questions\.map/)
  assert.match(page, /questions\.map\(\(\{ q, a \}, i\)/)
})

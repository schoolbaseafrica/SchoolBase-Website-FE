// An operator workspace page that fails must never show Next's bare "This page
// couldn't load". The layout and page load together, and on a link click only the
// page reloads, so an ended session reaches the page first. The workspace error
// screen asks /admin/session and sends an ended session to sign-in.
// Limit: this reads the file; the browser check of the real build is in the PR notes.
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"

const file = "src/app/admin/(workspace)/error.tsx"

test("the operator workspace has its own error screen", () => {
  assert.ok(existsSync(file), `${file} is missing: a failed page falls to the bare error`)
  const src = readFileSync(file, "utf8")
  assert.match(src, /^"use client"/, "error screens must be client components")
})

test("an ended session on a failed page goes to sign-in", () => {
  const src = readFileSync(file, "utf8")
  assert.match(
    src,
    /fetch\("\/admin\/session"/,
    "must ask whether the sign-in still holds"
  )
  assert.match(
    src,
    /status === 401\)\s*window\.location\.replace\("\/admin\/login\?expired=1"\)/,
    "a 401 must send the operator to /admin/login?expired=1"
  )
})

test("a failure with the session still valid offers to try again", () => {
  const src = readFileSync(file, "utf8")
  // Next 16 names the recovery prop `retry`.
  assert.match(src, /\{ retry \}/, "the error screen takes Next 16's retry prop")
  assert.match(src, /onClick=\{\(\) => retry\(\)\}/, "Try again must call retry")
})

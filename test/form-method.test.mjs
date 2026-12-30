// Without JavaScript (blocked, failed to load, or before load) a form with no
// method submits as GET, putting every field (passwords included) in the URL,
// browser history and server logs. Every form must say method="post" or "get",
// or have its own action. This reads the source, so it does not depend on any
// script running.
import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import test from "node:test"

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else if (/\.(tsx|jsx)$/.test(name)) yield path
  }
}

/** Each <form ...> opening tag, with attribute text outside {...} expressions. */
function* formTags(text) {
  for (const match of text.matchAll(/<form(?=[\s>/])/g)) {
    let depth = 0
    let quote = null
    let attributes = ""
    let i = match.index + match[0].length
    for (; i < text.length; i++) {
      const c = text[i]
      if (quote) {
        if (c === quote && text[i - 1] !== "\\") quote = null
      } else if (`"'\``.includes(c)) quote = c
      else if (c === "{") depth++
      else if (c === "}") depth--
      else if (c === ">" && depth === 0) break
      if (depth === 0 && c !== "}") attributes += c
    }
    yield { line: text.slice(0, match.index).split("\n").length, attributes }
  }
}

test("every form declares a method or its own action", () => {
  const src = join(process.cwd(), "src")
  const missing = []
  const credential = []
  let count = 0
  for (const file of files(src)) {
    const text = readFileSync(file, "utf8")
    for (const { line, attributes } of formTags(text)) {
      count++
      const where = `${relative(process.cwd(), file)}:${line}`
      if (!/\s(method|action)=/.test(attributes)) missing.push(where)
      // A form in a file with a password field must never be a GET form.
      if (/method="get"/i.test(attributes) && /type=\{?[^>]*"password"/.test(text)) {
        credential.push(where)
      }
    }
  }
  assert.ok(count > 0, "found the forms")
  assert.deepEqual(missing, [], 'add method="post" (or "get" for a search box)')
  assert.deepEqual(credential, [], "a form with a password field must not use GET")
})

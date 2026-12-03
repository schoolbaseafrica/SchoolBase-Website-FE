import "server-only"
import { cookies } from "next/headers"
import { ProfileRequestError, profileFetch, teacherCookie } from "@/lib/teacher-profile"

const TYPES = new Set(["image/jpeg", "image/png", "image/webp"])
const MAX_BYTES = 2 * 1024 * 1024
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** An image from the profile service, served by this site so the service stays private. */
export async function proxyImage(
  path: string,
  { teacher = false, cache }: { teacher?: boolean; cache: string }
) {
  try {
    const response = await profileFetch(path, { teacher })
    const type = response.headers.get("content-type") || ""
    if (!response.ok || !TYPES.has(type)) return new Response(null, { status: 404 })
    return new Response(await response.arrayBuffer(), {
      headers: {
        "content-type": type,
        "x-content-type-options": "nosniff",
        "cache-control": cache,
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}

/**
 * Reads an upload as it arrives and stops once it passes `maxBytes`, so an oversized body (or one
 * without an honest Content-Length) is never held in memory whole. Null when it is too big.
 */
async function readLimited(request: Request, maxBytes: number) {
  if (!request.body) return new ArrayBuffer(0)
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel().catch(() => {})
      return null
    }
    chunks.push(value)
  }
  const body = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return body.buffer
}

/**
 * A teacher's image upload, passed on to the service, which decodes and saves it again. Photos up
 * to 2 MB; `document` allows 5 MB (verification documents: photos or scans, no PDFs). Nothing is
 * read before the teacher's session cookie is seen, and never more than the limit.
 */
export async function forwardUpload(
  request: Request,
  path: string,
  { document = false }: { document?: boolean } = {}
) {
  if (!(await cookies()).get(teacherCookie)?.value)
    return Response.json({ message: "Please sign in again" }, { status: 401 })
  const type = request.headers.get("content-type") || ""
  const maxBytes = document ? 5 * 1024 * 1024 : MAX_BYTES
  if (!TYPES.has(type))
    return Response.json(
      {
        message: document
          ? "Choose a photo or scan (JPEG, PNG or WebP)"
          : "Choose a JPEG, PNG or WebP image",
      },
      { status: 400 }
    )
  const tooBig = Response.json(
    {
      message: document
        ? "The file must be 5 MB or smaller"
        : "The photo must be 2 MB or smaller",
    },
    { status: 413 }
  )
  if (Number(request.headers.get("content-length") || 0) > maxBytes) return tooBig
  const body = await readLimited(request, maxBytes)
  if (!body) return tooBig
  try {
    const response = await profileFetch(path, {
      method: "PUT",
      teacher: true,
      raw: { body, type },
    })
    const payload = (await response.json().catch(() => null)) as {
      message?: unknown
      id?: unknown
    } | null
    if (response.ok)
      return Response.json(
        typeof payload?.id === "string" ? { id: payload.id } : { ok: true }
      )
    return Response.json(
      {
        message:
          response.status < 500 && typeof payload?.message === "string"
            ? payload.message
            : "Upload failed",
      },
      { status: response.status === 401 ? 401 : 400 }
    )
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 401)
      return Response.json({ message: "Please sign in again" }, { status: 401 })
    return Response.json({ message: "Upload failed. Please try again." }, { status: 502 })
  }
}

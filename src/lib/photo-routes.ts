import "server-only"
import { ProfileRequestError, profileFetch } from "@/lib/teacher-profile"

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

/** A teacher's image upload, passed on to the service, which checks the bytes again. */
export async function forwardUpload(request: Request, path: string) {
  const type = request.headers.get("content-type") || ""
  if (!TYPES.has(type))
    return Response.json({ message: "Choose a JPEG, PNG or WebP image" }, { status: 400 })
  const tooBig = Response.json(
    { message: "The photo must be 2 MB or smaller" },
    { status: 400 }
  )
  if (Number(request.headers.get("content-length") || 0) > MAX_BYTES) return tooBig
  const body = await request.arrayBuffer()
  if (body.byteLength > MAX_BYTES) return tooBig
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

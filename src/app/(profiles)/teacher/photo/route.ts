import { ProfileRequestError, profileFetch } from "@/lib/teacher-profile"

const TYPES = new Set(["image/jpeg", "image/png", "image/webp"])
const MAX_BYTES = 2 * 1024 * 1024

/** The signed-in teacher's own photo, shown even while their page is hidden. */
export async function GET() {
  try {
    const response = await profileFetch("/me/photo", { teacher: true })
    const type = response.headers.get("content-type") || ""
    if (!response.ok || !TYPES.has(type)) return new Response(null, { status: 404 })
    return new Response(await response.arrayBuffer(), {
      headers: {
        "content-type": type,
        "x-content-type-options": "nosniff",
        "cache-control": "private, max-age=60",
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}

/** Photo upload from the profile editor; the profile service checks the bytes again. */
export async function PUT(request: Request) {
  const type = request.headers.get("content-type") || ""
  if (!TYPES.has(type))
    return Response.json({ message: "Choose a JPEG, PNG or WebP image" }, { status: 400 })
  const length = Number(request.headers.get("content-length") || 0)
  if (length > MAX_BYTES)
    return Response.json(
      { message: "The photo must be 2 MB or smaller" },
      { status: 400 }
    )
  const body = await request.arrayBuffer()
  if (body.byteLength > MAX_BYTES)
    return Response.json(
      { message: "The photo must be 2 MB or smaller" },
      { status: 400 }
    )
  try {
    const response = await profileFetch("/me/photo", {
      method: "PUT",
      teacher: true,
      raw: { body, type },
    })
    if (response.ok) return Response.json({ ok: true })
    const payload = (await response.json().catch(() => null)) as {
      message?: unknown
    } | null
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

import { platformRequest } from "@/lib/platform-admin"
import { profileFetch } from "@/lib/teacher-profile"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"])

/**
 * A teacher's verification document, for staff who can act on profiles (not viewers). A route
 * handler is outside the console layout, so it checks the operator itself. The profile service
 * records every opening against the operator.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ teacherId: string; documentId: string }> }
) {
  const { teacherId, documentId } = await context.params
  if (!UUID.test(teacherId) || !UUID.test(documentId))
    return new Response(null, { status: 404 })
  let operator: { email: string; role: string }
  try {
    operator = await platformRequest<{ email: string; role: string }>("/operators/me")
  } catch {
    return new Response("Sign in to the Platform first.", { status: 401 })
  }
  if (operator.role !== "operator" && operator.role !== "platform_admin")
    return new Response("Viewers can’t open verification documents.", { status: 403 })
  try {
    const response = await profileFetch(
      `/admin/verifications/${teacherId}/documents/${documentId}`,
      { operator: operator.email }
    )
    const type = response.headers.get("content-type") || ""
    if (!response.ok || !TYPES.has(type))
      return new Response("This document is not available.", { status: 404 })
    return new Response(await response.arrayBuffer(), {
      headers: {
        "content-type": type,
        "content-disposition": "inline",
        "x-content-type-options": "nosniff",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
      },
    })
  } catch {
    return new Response("This document is not available.", { status: 502 })
  }
}

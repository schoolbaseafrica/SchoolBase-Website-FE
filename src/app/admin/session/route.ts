import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { platformCookie, platformRequest } from "@/lib/platform-admin"

export const dynamic = "force-dynamic"

/**
 * Whether the operator's sign-in still holds. Open workspace tabs ask this so an
 * expired or revoked session sends them to the sign-in page instead of leaving
 * a stale page that fails on the next click. 204 signed in, 401 not, 503 when
 * the platform service can't be reached (the tab then keeps its page).
 */
export async function GET() {
  try {
    await platformRequest("/operators/me")
    return new NextResponse(null, {
      status: 204,
      headers: { "cache-control": "no-store" },
    })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      ;(await cookies()).delete({ name: platformCookie, path: "/admin" })
      return new NextResponse(null, {
        status: 401,
        headers: { "cache-control": "no-store" },
      })
    }
    return new NextResponse(null, {
      status: 503,
      headers: { "cache-control": "no-store" },
    })
  }
}

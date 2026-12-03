import { NextResponse, type NextRequest } from "next/server"

// Kept in step with src/lib/teacher-profile.ts (that module is server-only, so not imported here).
const teacherCookie = "sb_teacher_session"
const TEACHER_SESSION_SECONDS = 90 * 24 * 60 * 60

/**
 * The profile service renews a teacher's session each time it's used; renew the browser cookie
 * too, so a teacher who keeps using the site is never signed out after 90 days. The service still
 * decides whether the session is valid.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next()
  const token = request.cookies.get(teacherCookie)?.value
  if (token && /^[A-Za-z0-9_-]{40,100}$/.test(token)) {
    response.cookies.set(teacherCookie, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: TEACHER_SESSION_SECONDS,
    })
  }
  return response
}

export const config = {
  matcher: ["/teacher", "/teacher/:path*", "/profile/:path*"],
}

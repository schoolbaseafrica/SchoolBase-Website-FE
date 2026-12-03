import { proxyImage } from "@/lib/photo-routes"

/** The teacher's photo, fetched from the profile service so it stays private to this site. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ handle: string }> }
) {
  const { handle } = await context.params
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(handle) || handle.length > 60)
    return new Response(null, { status: 404 })
  return proxyImage(`/profiles/${handle}/photo`, { cache: "public, max-age=300" })
}

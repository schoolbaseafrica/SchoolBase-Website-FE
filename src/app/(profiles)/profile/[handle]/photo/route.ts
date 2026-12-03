import { profileFetch } from "@/lib/teacher-profile"

/** The teacher's photo, fetched from the profile service so it stays private to this site. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ handle: string }> }
) {
  const { handle } = await context.params
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(handle) || handle.length > 60)
    return new Response(null, { status: 404 })
  const response = await profileFetch(`/profiles/${handle}/photo`)
  const type = response.headers.get("content-type") || ""
  if (!response.ok || !/^image\/(jpeg|png|webp)$/.test(type))
    return new Response(null, { status: 404 })
  return new Response(await response.arrayBuffer(), {
    headers: {
      "content-type": type,
      "x-content-type-options": "nosniff",
      "cache-control": "public, max-age=300",
    },
  })
}

import { UUID, proxyImage } from "@/lib/photo-routes"

/** A post's photo in the teacher's own list, shown even if staff hid the post. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  if (!UUID.test(id)) return new Response(null, { status: 404 })
  return proxyImage(`/me/posts/${id}/photo`, {
    teacher: true,
    cache: "private, max-age=60",
  })
}

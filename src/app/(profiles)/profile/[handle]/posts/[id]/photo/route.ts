import { UUID, proxyImage } from "@/lib/photo-routes"

/** A post's photo on the public page. Cached briefly, so a post staff hide drops off soon. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  if (!UUID.test(id)) return new Response(null, { status: 404 })
  return proxyImage(`/posts/${id}/photo`, { cache: "public, max-age=300" })
}

import { forwardUpload } from "@/lib/photo-routes"

/** A verification document (identity or proof of teaching), passed to the profile service. */
export async function PUT(
  request: Request,
  context: { params: Promise<{ kind: string }> }
) {
  const { kind } = await context.params
  if (kind !== "identity" && kind !== "teaching")
    return new Response(null, { status: 404 })
  return forwardUpload(request, `/me/verification/${kind}`, { document: true })
}

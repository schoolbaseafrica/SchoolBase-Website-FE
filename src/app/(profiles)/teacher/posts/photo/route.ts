import { forwardUpload } from "@/lib/photo-routes"

/** A photo for a post the teacher is about to publish; returns its id. */
export function PUT(request: Request) {
  return forwardUpload(request, "/me/posts/photo")
}

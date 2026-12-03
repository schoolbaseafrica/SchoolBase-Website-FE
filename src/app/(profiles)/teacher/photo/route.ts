import { forwardUpload, proxyImage } from "@/lib/photo-routes"

/** The signed-in teacher's own photo, shown even while their page is hidden. */
export function GET() {
  return proxyImage("/me/photo", { teacher: true, cache: "private, max-age=60" })
}

/** Photo upload from the profile editor. */
export function PUT(request: Request) {
  return forwardUpload(request, "/me/photo")
}

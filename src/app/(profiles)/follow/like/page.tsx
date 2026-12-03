import type { Metadata } from "next"
import { LikeForm } from "../../profile/forms"

export const metadata: Metadata = {
  title: "Like a post · SchoolBase",
  robots: { index: false },
}

/** From the like link in a post email. A button, not an automatic like: mail scanners open links. */
export default async function LikePage({
  searchParams,
}: {
  searchParams: Promise<{
    post?: string | string[]
    follower?: string | string[]
    signature?: string | string[]
  }>
}) {
  const { post, follower, signature } = await searchParams
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="mb-6 text-3xl font-bold">Like this post?</h1>
      {typeof post === "string" &&
      typeof follower === "string" &&
      typeof signature === "string" ? (
        <LikeForm post={post} follower={follower} signature={signature} />
      ) : (
        <p className="text-slate-600">
          This link is incomplete. Open it again from your email.
        </p>
      )}
    </div>
  )
}

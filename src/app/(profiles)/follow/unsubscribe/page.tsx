import type { Metadata } from "next"
import { UnsubscribeForm } from "../../profile/forms"

export const metadata: Metadata = {
  title: "Unsubscribe · SchoolBase",
  robots: { index: false },
}

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ follower?: string | string[]; signature?: string | string[] }>
}) {
  const { follower, signature } = await searchParams
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="mb-6 text-3xl font-bold">Stop these emails?</h1>
      {typeof follower === "string" && typeof signature === "string" ? (
        <UnsubscribeForm follower={follower} signature={signature} />
      ) : (
        <p className="text-slate-600">
          This link is incomplete. Open it again from your email.
        </p>
      )}
    </div>
  )
}

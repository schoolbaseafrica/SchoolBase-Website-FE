import type { Metadata } from "next"
import { ConfirmFollowForm } from "../../profile/forms"

export const metadata: Metadata = {
  title: "Confirm follow · SchoolBase",
  robots: { index: false },
}

export default async function ConfirmFollowPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const { token } = await searchParams
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="mb-6 text-3xl font-bold">Confirm you’re following</h1>
      {typeof token === "string" && token ? (
        <ConfirmFollowForm token={token} />
      ) : (
        <p className="text-slate-600">
          This link is incomplete. Open it again from your email.
        </p>
      )}
    </div>
  )
}

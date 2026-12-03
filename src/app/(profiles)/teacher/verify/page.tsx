import type { Metadata } from "next"
import { VerifyForm } from "./verify-form"

export const metadata: Metadata = {
  title: "Confirm your email · SchoolBase",
  robots: { index: false },
}

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const { token } = await searchParams
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="mb-3 text-3xl font-bold">Confirm your email</h1>
      {typeof token === "string" && token ? (
        <>
          <p className="mb-6 text-slate-600">
            Press continue to finish signing in and set up your profile.
          </p>
          <VerifyForm token={token} />
        </>
      ) : (
        <p className="text-slate-600">
          This link is incomplete. Open it again from your email.
        </p>
      )}
    </div>
  )
}

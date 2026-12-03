import type { Metadata } from "next"
import Link from "next/link"
import { naira, profileRequest } from "@/lib/teacher-profile"

export const metadata: Metadata = {
  title: "Thank you · SchoolBase",
  robots: { index: false },
}
export const dynamic = "force-dynamic"

type Outcome = {
  status: "paid" | "pending" | "failed"
  amount_kobo: number
  full_name: string
  handle: string
}

/** Back from Paystack: the profile service confirms the payment with Paystack itself. */
export default async function GiftThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string | string[]; trxref?: string | string[] }>
}) {
  const params = await searchParams
  const reference = [params.reference, params.trxref].find(
    (value): value is string =>
      typeof value === "string" && /^sbg_[0-9a-f]{24}$/.test(value)
  )
  const outcome = reference
    ? await profileRequest<Outcome>("/gifts/confirm", {
        method: "POST",
        json: { reference },
      }).catch(() => null)
    : null
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      {!outcome ? (
        <>
          <h1 className="text-3xl font-bold">We couldn’t find that gift</h1>
          <p className="mt-4 text-slate-600">
            If you were charged, Paystack has emailed you a receipt and the gift will
            still reach the teacher.
          </p>
        </>
      ) : outcome.status === "paid" ? (
        <>
          <h1 className="text-3xl font-bold">Thank you!</h1>
          <p className="mt-4 text-lg text-slate-700">
            Your gift of <strong>{naira(outcome.amount_kobo)}</strong> to{" "}
            <strong>{outcome.full_name}</strong> went through. Paystack has emailed you a
            receipt.
          </p>
        </>
      ) : outcome.status === "pending" ? (
        <>
          {/* Paystack is still confirming: look again shortly. */}
          <meta httpEquiv="refresh" content="5" />
          <h1 className="text-3xl font-bold">Confirming your payment…</h1>
          <p className="mt-4 text-slate-600">
            This usually takes a few seconds. You can close this page: if you were
            charged, your gift will reach {outcome.full_name}.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold">The payment didn’t go through</h1>
          <p className="mt-4 text-slate-600">
            You haven’t been charged. You can try again.
          </p>
        </>
      )}
      {outcome && (
        <Link
          href={`/profile/${outcome.handle}`}
          className="mt-6 inline-block font-semibold text-red-700 hover:underline"
        >
          Back to {outcome.full_name}’s page →
        </Link>
      )}
    </div>
  )
}

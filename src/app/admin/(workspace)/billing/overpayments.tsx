import Link from "next/link"
import { formatTime, naira, platformRequest } from "@/lib/platform-admin"
import { RefundForm } from "./refund-form"

type Overpayment = {
  id: string
  /** Left to refund, after any part used to pay a later charge. */
  amount_kobo: number
  applied_kobo: number
  invoice_id: string
  /** From a payment beyond what was owed, or a credit made after the invoice was paid. */
  source: "payment" | "credit"
  received_kobo: number | null
  credit_kobo: number | null
  credit_reason: string | null
  created_at: string
  refunded_at: string | null
  refund_note: string | null
  invoice_number: string
  school_slug: string
  school_name: string
  reference: string | null
}

/**
 * Money a school is owed back on an invoice: paid beyond what it needed (two
 * checkouts both paid, a bank transfer too large) or credited after it was
 * paid. Shown until refunded, then for 90 days.
 */
export async function Overpayments({ isAdmin }: { isAdmin: boolean }) {
  const rows = await platformRequest<Overpayment[]>("/billing/overpayments").catch(
    () => null
  )
  if (!rows?.length) return null
  const open = rows.filter((row) => !row.refunded_at)
  return (
    <section
      aria-labelledby="overpayments"
      className={`mt-6 rounded-2xl border p-5 ${open.length ? "border-red-200 bg-red-50" : "border-slate-200 bg-white"}`}
    >
      <h2 id="overpayments" className="text-xl font-bold">
        Payments to refund
      </h2>
      <p className="mt-1 text-sm text-slate-700">
        A school paid more than the invoice needed, or was credited after paying. Refund
        the amount (in Paystack for an online payment, by bank otherwise), then record it
        here. A later charge on the same invoice is paid from this first, and the amount
        shrinks.
      </p>
      <ul className="mt-4 space-y-2">
        {rows.map((row) => (
          <li
            key={row.id}
            className="rounded-xl border border-slate-200 bg-white p-3 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{naira(row.amount_kobo)}</strong> to refund to {row.school_name} ·
                invoice{" "}
                <Link
                  className="text-red-700 hover:underline"
                  href={`/admin/billing/invoices/${row.invoice_id}`}
                >
                  {row.invoice_number}
                </Link>{" "}
                · since {formatTime(row.created_at)}
              </span>
              {row.refunded_at ? (
                <span className="text-xs text-slate-600">
                  Refunded {formatTime(row.refunded_at)}
                </span>
              ) : (
                isAdmin && <RefundForm id={row.id} amountKobo={row.amount_kobo} />
              )}
            </div>
            <p className="mt-1 text-xs break-all text-slate-500">
              {row.source === "credit"
                ? `Credit of ${naira(row.credit_kobo ?? 0)} after payment${row.credit_reason ? `: ${row.credit_reason}` : ""}`
                : `Payment ${row.reference} · received ${naira(row.received_kobo ?? 0)}`}
              {row.applied_kobo > 0
                ? ` · ${naira(row.applied_kobo)} used for a later charge`
                : ""}
              {row.refund_note ? ` · ${row.refund_note}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

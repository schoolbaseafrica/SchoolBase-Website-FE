import Link from "next/link"
import { BillingInvoiceDetail, naira, platformRequest } from "@/lib/platform-admin"
import {
  adjustedTotal,
  adjustedVat,
  awaitingRefund,
  ledger,
  paymentMethod,
  refunded,
} from "@/lib/subscription-ledger"
import { InvoiceStatus } from "../../../_components/invoice-status"
import { InvoiceActions } from "../../../schools/[slug]/billing-forms"
import { DocumentDownloads } from "./document-downloads"
import { InvoiceItems } from "./invoice-items"

const when = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
  })

/** One invoice's full history: what the school sees, plus who did what. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [detail, me] = await Promise.all([
    platformRequest<BillingInvoiceDetail & { invoice: { school_slug: string } }>(
      `/invoices/${encodeURIComponent(id)}/detail`
    ).catch(() => null),
    platformRequest<{ role: string }>("/operators/me").catch(() => null),
  ])
  if (!detail)
    return (
      <p role="alert" className="rounded-xl border bg-white p-5">
        Invoice details could not be loaded.
      </p>
    )
  const { invoice } = detail
  const entries = ledger(detail)
  const closing = entries.at(-1)?.balance_kobo ?? 0
  const vat = adjustedVat(detail)
  const refundDue = awaitingRefund(detail)
  const givenBack = refunded(detail)
  const adjustmentById = new Map(detail.adjustments.map((item) => [item.id, item]))
  const receiptById = new Map(detail.receipts.map((item) => [item.id, item]))
  return (
    <main className="space-y-6">
      <Link href="/admin/billing" className="text-sm text-red-700 hover:underline">
        ← Billing
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex flex-wrap items-center gap-3 text-3xl font-bold">
            Invoice {invoice.number} <InvoiceStatus status={invoice.status} />
          </h1>
          <p className="mt-1 text-slate-600">
            <Link
              className="text-red-700 hover:underline"
              href={`/admin/schools/${invoice.school_slug}`}
            >
              {invoice.school_name}
            </Link>{" "}
            · {invoice.period_label}
            {invoice.period_starts_on && invoice.period_ends_on
              ? `, ${when(`${invoice.period_starts_on}T12:00:00Z`)} to ${when(`${invoice.period_ends_on}T12:00:00Z`)}`
              : " (one-off)"}
          </p>
          <p className="text-sm text-slate-600">
            Issued {when(invoice.issued_at)} · due {when(`${invoice.due_on}T12:00:00Z`)}
            {invoice.void_reason ? ` · cancelled: ${invoice.void_reason}` : ""}
          </p>
        </div>
        <DocumentDownloads detail={detail} />
      </div>

      {me?.role === "platform_admin" && invoice.status !== "void" && (
        <section className="rounded-xl border bg-white p-5">
          <h2 className="font-bold">Record against this invoice</h2>
          <p className="mt-1 text-sm text-slate-600">
            Payment: money received by transfer, cash or cheque (it gets a receipt).
            Credit: reduce the bill. Charge: add to it. Amounts include VAT.
          </p>
          <div className="mt-3">
            <InvoiceActions
              key={`${invoice.id}-${invoice.outstanding_kobo}-${closing}`}
              slug={invoice.school_slug}
              id={invoice.id}
              canVoid={invoice.paid_kobo === 0}
            />
          </div>
        </section>
      )}

      <section className="rounded-xl bg-white">
        <InvoiceItems detail={detail} naira={naira} />
      </section>

      <section className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <caption className="border-b px-4 py-3 text-left font-bold">
            History: issued, changed and paid, oldest first
          </caption>
          <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Details</th>
              <th className="px-4 py-2 text-right">Charged</th>
              <th className="px-4 py-2 text-right">Paid or credited</th>
              <th className="px-4 py-2 text-right">Balance</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, index) => {
              const adjustment = entry.source_id
                ? adjustmentById.get(entry.source_id)
                : undefined
              const receipt =
                entry.kind === "payment" && entry.source_id
                  ? receiptById.get(entry.source_id)
                  : undefined
              const by =
                entry.kind === "charge" || entry.kind === "credit"
                  ? adjustment?.created_by
                  : receipt?.recorded_by
              return (
                <tr
                  key={`${entry.kind}-${entry.source_id ?? index}`}
                  className="border-t align-top"
                >
                  <td className="px-4 py-2 whitespace-nowrap">{when(entry.at)}</td>
                  <td className="px-4 py-2">
                    {entry.description}
                    {(by ||
                      receipt?.note ||
                      (adjustment && adjustment.vat_kobo !== undefined)) && (
                      <span className="block text-xs text-slate-500">
                        {[
                          adjustment && entry.kind !== "refund"
                            ? `VAT ${naira(adjustment.vat_kobo ?? 0)}`
                            : null,
                          by ? `by ${by}` : null,
                          receipt?.note ?? null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {entry.debit_kobo ? naira(entry.debit_kobo) : ""}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {entry.credit_kobo ? naira(entry.credit_kobo) : ""}
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    {entry.balance_kobo < 0
                      ? `${naira(-entry.balance_kobo)} in credit`
                      : naira(entry.balance_kobo)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <dl className="grid gap-x-6 gap-y-1 border-t p-4 text-sm sm:grid-cols-[auto_auto] sm:justify-end">
          <dt className="text-slate-600">Amended total (VAT included)</dt>
          <dd className="text-right">{naira(adjustedTotal(invoice))}</dd>
          {vat !== null && (
            <>
              <dt className="text-slate-600">of which VAT</dt>
              <dd className="text-right">{naira(vat)}</dd>
            </>
          )}
          <dt className="text-slate-600">Paid</dt>
          <dd className="text-right">{naira(invoice.paid_kobo)}</dd>
          {givenBack > 0 && (
            <>
              <dt className="text-slate-600">Refunded to the school</dt>
              <dd className="text-right">{naira(givenBack)}</dd>
            </>
          )}
          <dt className="font-semibold">{closing < 0 ? "In credit" : "Balance due"}</dt>
          <dd className="text-right font-semibold">{naira(Math.abs(closing))}</dd>
        </dl>
      </section>

      {detail.receipts.length > 0 && (
        <section className="rounded-xl border bg-white p-5 text-sm">
          <h2 className="font-bold">Receipts</h2>
          <ul className="mt-2 space-y-1">
            {detail.receipts.map((item) => (
              <li key={item.id}>
                {when(item.paid_at)} · {naira(item.amount_kobo)} · {paymentMethod(item)} ·{" "}
                <span className="break-all">{item.reference}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {refundDue > 0 && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
          {naira(refundDue)} on this invoice is waiting to be refunded. Record the refund
          under{" "}
          <Link
            className="font-semibold text-red-700 hover:underline"
            href="/admin/billing"
          >
            Billing → Payments to refund
          </Link>{" "}
          once it is made.
        </p>
      )}
    </main>
  )
}

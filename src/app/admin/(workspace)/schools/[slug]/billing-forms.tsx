"use client"

import { useActionState, useState } from "react"
import {
  addBillingPeriod,
  adjustInvoice,
  issueDueInvoices,
  issueServiceInvoice,
  recordInvoicePayment,
  setBillingContract,
  voidInvoice,
} from "../../../actions"

const field = "rounded-lg border border-slate-300 px-3 py-2 text-sm"
const primary =
  "rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
const secondary = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"

function Error({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="w-full text-sm text-red-700">
      {message}
    </p>
  ) : null
}

/** Set (or change) the school's price; the previous contract ends on the new start date. */
export function ContractForm({
  slug,
  hasContract,
}: {
  slug: string
  hasContract: boolean
}) {
  const [error, action, pending] = useActionState(setBillingContract, null)
  const [open, setOpen] = useState(!hasContract)
  if (!open)
    return (
      <button type="button" className={secondary} onClick={() => setOpen(true)}>
        Change price
      </button>
    )
  return (
    <form action={action} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="slug" value={slug} />
      <label className="text-sm">
        Price (₦, VAT included)
        <input
          name="amount"
          required
          inputMode="decimal"
          placeholder="150,000"
          className={`${field} mt-1 block w-36`}
        />
      </label>
      <label className="text-sm">
        Per
        <select name="cadence" className={`${field} mt-1 block`}>
          <option value="term">Term</option>
          <option value="year">Year</option>
        </select>
      </label>
      <label className="text-sm">
        From
        <input name="starts_on" type="date" required className={`${field} mt-1 block`} />
      </label>
      <label className="text-sm">
        Reason
        <input
          name="reason"
          required
          maxLength={1000}
          placeholder="Signed contract"
          className={`${field} mt-1 block w-56`}
        />
      </label>
      <button disabled={pending} className={primary}>
        {pending ? "Saving…" : "Save price"}
      </button>
      {hasContract && (
        <button type="button" className={secondary} onClick={() => setOpen(false)}>
          Cancel
        </button>
      )}
      <Error message={error} />
    </form>
  )
}

/** A billing period with its real dates (terms are not equal lengths). */
export function PeriodForm({ slug }: { slug: string }) {
  const [error, action, pending] = useActionState(addBillingPeriod, null)
  return (
    <form action={action} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="slug" value={slug} />
      <label className="text-sm">
        Period
        <input
          name="label"
          required
          maxLength={80}
          placeholder="First term 2026/2027"
          className={`${field} mt-1 block w-52`}
        />
      </label>
      <label className="text-sm">
        Starts
        <input name="starts_on" type="date" required className={`${field} mt-1 block`} />
      </label>
      <label className="text-sm">
        Ends
        <input name="ends_on" type="date" required className={`${field} mt-1 block`} />
      </label>
      <label className="flex items-center gap-2 pb-2 text-sm">
        <input type="checkbox" name="free" /> Free (trial)
      </label>
      <button disabled={pending} className={primary}>
        {pending ? "Adding…" : "Add period"}
      </button>
      <Error message={error} />
    </form>
  )
}

const lagosToday = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" })

/**
 * A one-off invoice for a service outside the subscription (SEO,
 * deployment, training). The school sees it with its other invoices, can
 * pay it online, and a payment received another way is recorded on it.
 */
export function ServiceInvoiceForm({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState([0])
  const [error, action, pending] = useActionState(
    async (state: string | null, form: FormData) => {
      const result = await issueServiceInvoice(state, form)
      if (result === null) {
        setOpen(false)
        setRows([0])
      }
      return result
    },
    null
  )
  if (!open)
    return (
      <button type="button" className={secondary} onClick={() => setOpen(true)}>
        New one-off invoice
      </button>
    )
  return (
    <form
      action={action}
      className="mt-3 w-full space-y-3 rounded-xl border border-slate-200 p-4"
    >
      <input type="hidden" name="slug" value={slug} />
      <p className="text-xs text-slate-600">
        For a service outside the subscription, such as SEO or a deployment fee. It is
        issued now and the school sees it with its invoices. A late one-off invoice never
        pauses the school&apos;s features.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm">
          Title
          <input
            name="title"
            required
            maxLength={120}
            placeholder="SEO and deployment"
            className={`${field} mt-1 block w-64`}
          />
        </label>
        <label className="text-sm">
          Due
          <input
            name="due_on"
            type="date"
            required
            min={lagosToday()}
            className={`${field} mt-1 block`}
          />
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" name="vat" defaultChecked /> Prices include 7.5% VAT
        </label>
      </div>
      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={row} className="flex flex-wrap items-end gap-2">
            <input
              name="description"
              required
              maxLength={200}
              placeholder="e.g. Search engine optimisation, one-time setup"
              aria-label={`Item ${index + 1}`}
              className={`${field} w-80`}
            />
            <input
              name="amount"
              required
              inputMode="decimal"
              placeholder="₦ amount"
              aria-label={`Item ${index + 1} amount`}
              className={`${field} w-32`}
            />
            {rows.length > 1 && (
              <button
                type="button"
                className={secondary}
                onClick={() => setRows(rows.filter((other) => other !== row))}
              >
                Remove
              </button>
            )}
          </div>
        ))}
        {rows.length < 20 && (
          <button
            type="button"
            className={secondary}
            onClick={() => setRows([...rows, Math.max(...rows) + 1])}
          >
            Add item
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} className={primary}>
          {pending ? "Issuing…" : "Issue invoice"}
        </button>
        <button type="button" className={secondary} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
      <Error message={error} />
    </form>
  )
}

export function IssueButton({ slug }: { slug: string }) {
  const [error, action, pending] = useActionState(issueDueInvoices, null)
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="slug" value={slug} />
      <button disabled={pending} className={secondary}>
        {pending ? "Issuing…" : "Issue due invoices now"}
      </button>
      <Error message={error} />
    </form>
  )
}

/** Credit, charge or void one invoice; each needs a reason. */
export function InvoiceActions({
  slug,
  id,
  canVoid,
}: {
  slug: string
  id: string
  canVoid: boolean
}) {
  const [mode, setMode] = useState<"" | "payment" | "credit" | "charge" | "void">("")
  const [adjustError, adjust, adjusting] = useActionState(adjustInvoice, null)
  const [voidError, cancel, voiding] = useActionState(voidInvoice, null)
  const [paymentError, pay, paying] = useActionState(recordInvoicePayment, null)
  if (!mode)
    return (
      <div className="flex flex-wrap justify-end gap-1">
        <button type="button" className={secondary} onClick={() => setMode("payment")}>
          Payment
        </button>
        <button type="button" className={secondary} onClick={() => setMode("credit")}>
          Credit
        </button>
        <button type="button" className={secondary} onClick={() => setMode("charge")}>
          Charge
        </button>
        {canVoid && (
          <button type="button" className={secondary} onClick={() => setMode("void")}>
            Void
          </button>
        )}
      </div>
    )
  if (mode === "payment")
    return (
      <form action={pay} className="flex flex-wrap items-end justify-end gap-2">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="id" value={id} />
        <p className="w-full text-right text-xs text-slate-600">
          Money received outside Paystack. It gets a receipt; use Credit only to reduce
          the bill.
        </p>
        <input
          name="amount"
          required
          inputMode="decimal"
          placeholder="₦ received"
          aria-label="Amount received"
          className={`${field} w-28`}
        />
        <input
          name="paid_on"
          required
          type="date"
          max={new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" })}
          aria-label="Date received"
          className={field}
        />
        <select
          name="channel"
          required
          defaultValue="bank_transfer"
          aria-label="How it was paid"
          className={field}
        >
          <option value="bank_transfer">Bank transfer</option>
          <option value="cash">Cash</option>
          <option value="cheque">Cheque</option>
          <option value="other">Other</option>
        </select>
        <input
          name="reference"
          maxLength={100}
          placeholder="Bank reference (optional)"
          aria-label="Bank reference"
          className={`${field} w-44`}
        />
        <input
          name="note"
          maxLength={1000}
          placeholder="Note (optional)"
          aria-label="Note"
          className={`${field} w-44`}
        />
        <button disabled={paying} className={primary}>
          Record payment
        </button>
        <button type="button" className={secondary} onClick={() => setMode("")}>
          Cancel
        </button>
        <Error message={paymentError} />
      </form>
    )
  return (
    <form
      action={mode === "void" ? cancel : adjust}
      className="flex flex-wrap items-end justify-end gap-2"
    >
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="id" value={id} />
      {mode !== "void" && (
        <>
          <input type="hidden" name="kind" value={mode} />
          <input
            name="amount"
            required
            inputMode="decimal"
            placeholder="₦ amount"
            className={`${field} w-28`}
          />
        </>
      )}
      <input
        name="reason"
        required
        maxLength={1000}
        placeholder={
          mode === "credit"
            ? "e.g. goodwill for downtime"
            : mode === "charge"
              ? "e.g. extra setup"
              : "Why void it"
        }
        className={`${field} w-48`}
      />
      <button disabled={adjusting || voiding} className={primary}>
        {mode === "void" ? "Void" : mode === "credit" ? "Credit" : "Charge"}
      </button>
      <button type="button" className={secondary} onClick={() => setMode("")}>
        Cancel
      </button>
      <Error message={mode === "void" ? voidError : adjustError} />
    </form>
  )
}

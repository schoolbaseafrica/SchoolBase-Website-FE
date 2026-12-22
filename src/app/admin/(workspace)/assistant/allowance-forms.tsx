"use client"

import { useActionState } from "react"
import { grantAgentAllowance, setAgentTopupPrice } from "@/app/admin/actions"

const field =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-red-500"
const button =
  "rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"

function Status({ message }: { message: string | null }) {
  return message ? (
    <p role="status" className="text-sm text-slate-700">
      {message}
    </p>
  ) : null
}

/** A platform admin sets what one top-up costs a school and what it buys. */
export function TopupPriceForm({
  current,
}: {
  current: { price_kobo: number; vat_rate_bp: number; budget_usd: number } | null
}) {
  const [message, action, pending] = useActionState(setAgentTopupPrice, null)
  return (
    <form
      action={action}
      className="mt-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
    >
      <h3 className="text-lg font-bold">Set the top-up price</h3>
      <div className="grid gap-5 sm:grid-cols-3">
        <label className="text-sm font-semibold">
          Price, ₦ (VAT included)
          <input
            name="price_naira"
            required
            inputMode="decimal"
            defaultValue={current ? String(current.price_kobo / 100) : ""}
            className={field}
          />
        </label>
        <label className="text-sm font-semibold">
          VAT rate, %
          <input
            name="vat_percent"
            required
            inputMode="decimal"
            defaultValue={current ? String(current.vat_rate_bp / 100) : "7.5"}
            className={field}
          />
        </label>
        <label className="text-sm font-semibold">
          Model budget, US$
          <input
            name="budget_usd"
            required
            inputMode="decimal"
            defaultValue={current ? String(current.budget_usd) : ""}
            className={field}
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">
            What one top-up may spend on the model. Schools see only a percentage.
          </span>
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Reason
        <textarea name="reason" required maxLength={1000} rows={2} className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={pending} className={button}>
          {pending ? "Saving…" : "Save price"}
        </button>
        <Status message={message} />
      </div>
    </form>
  )
}

/** A platform admin gives a school an allowance without charge. */
export function GrantForm({
  schools,
  today,
}: {
  schools: Array<{ slug: string; name: string }>
  today: string
}) {
  const [message, action, pending] = useActionState(grantAgentAllowance, null)
  return (
    <form
      action={action}
      className="mt-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
    >
      <h3 className="text-lg font-bold">Give an allowance without charge</h3>
      <p className="text-sm text-slate-600">
        For a pilot or a goodwill credit. It is recorded with your name and reason, and no
        invoice is made.
      </p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-semibold">
          School
          <select name="school" required className={field}>
            {schools.map((school) => (
              <option key={school.slug} value={school.slug}>
                {school.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Model budget, US$
          <input name="budget_usd" required inputMode="decimal" className={field} />
        </label>
        <label className="text-sm font-semibold">
          First day
          <input
            name="starts_on"
            type="date"
            required
            max={today}
            defaultValue={today}
            className={field}
          />
        </label>
        <label className="text-sm font-semibold">
          Last day
          <input name="ends_before" type="date" required min={today} className={field} />
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Reason
        <textarea name="reason" required maxLength={1000} rows={2} className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={pending || !schools.length} className={button}>
          {pending ? "Giving…" : "Give allowance"}
        </button>
        <Status message={message} />
      </div>
    </form>
  )
}

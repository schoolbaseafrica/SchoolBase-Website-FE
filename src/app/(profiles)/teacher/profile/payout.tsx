"use client"

import { useActionState, useState } from "react"
import type { Payout } from "@/lib/teacher-profile"
import { checkPayoutAccount, savePayoutAccount } from "../actions"
import { button, field } from "../../profile/forms"

/**
 * Where gifts are paid: the teacher's bank account, held by Paystack as a subaccount. The bank
 * confirms the account name before it is saved. SchoolBase never holds the money.
 */
export function PayoutPanel({
  payout,
  banks,
  verified,
}: {
  payout: Payout | null
  banks: { name: string; code: string }[] | null
  verified: boolean
}) {
  const account = payout?.account ?? null
  const [editing, setEditing] = useState(!account)
  const [bank, setBank] = useState("")
  const [number, setNumber] = useState("")
  const [checked, check, checking] = useActionState(checkPayoutAccount, null)
  const [saved, save, saving] = useActionState(
    async (previous: Awaited<ReturnType<typeof savePayoutAccount>>, form: FormData) => {
      const outcome = await savePayoutAccount(previous, form)
      if (outcome?.ok) setEditing(false)
      return outcome
    },
    null
  )
  // A name found for exactly what is in the boxes now; changing either asks again.
  const [checkedFor, setCheckedFor] = useState("")
  const current = `${bank}|${number}`
  const found = checked?.ok && checkedFor === current ? checked.accountName : null

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold">Receive gifts</h2>
      <p className="mt-1 text-slate-600">
        Supporters can send you money from your page. Paystack pays it into your bank
        account, minus its fee. SchoolBase takes nothing and never holds the money.
      </p>

      {account && (
        <div className="mt-4 rounded-2xl border border-slate-200 p-4">
          <p className="font-semibold">{account.account_name}</p>
          <p className="text-sm text-slate-600">
            {account.bank_name} · account ending {account.account_last4}
          </p>
          <p
            className={`mt-2 text-sm ${payout?.payouts === "active" ? "text-green-800" : "text-amber-800"}`}
          >
            {payout?.payouts === "active"
              ? "✓ Gifts are paid to this account."
              : payout?.held_because === "bank_changed"
                ? "Gifts are held while our team checks your new account."
                : "Gifts are held safely until you’re verified (see Get verified above)."}
          </p>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="mt-2 text-sm font-semibold text-red-700 hover:underline"
            >
              Change account
            </button>
          )}
        </div>
      )}

      {editing &&
        (banks === null ? (
          <p className="mt-4 text-sm text-slate-600">
            Gifts aren’t available yet. Please check back soon.
          </p>
        ) : (
          <form action={found ? save : check} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Bank
                <select
                  name="bank_code"
                  required
                  value={bank}
                  onChange={(event) => setBank(event.target.value)}
                  className={field}
                >
                  <option value="">Choose your bank</option>
                  {banks.map((entry) => (
                    <option key={entry.code} value={entry.code}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Account number
                <input
                  name="account_number"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={number}
                  onChange={(event) => setNumber(event.target.value.replace(/\D/g, ""))}
                  placeholder="10 digits"
                  className={field}
                />
              </label>
            </div>
            {found && (
              <p role="status" className="rounded-xl bg-slate-50 px-4 py-3">
                The bank says this account belongs to <strong>{found}</strong>.
                {verified && " Gifts will be held until our team checks the new account."}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                disabled={checking || saving}
                onClick={() => setCheckedFor(current)}
                className={button}
              >
                {found
                  ? saving
                    ? "Saving…"
                    : "Yes, pay gifts to this account"
                  : checking
                    ? "Checking…"
                    : "Check account"}
              </button>
              {account && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="text-sm text-slate-500 underline"
                >
                  Cancel
                </button>
              )}
            </div>
            {[checked, saved].map(
              (result, index) =>
                result &&
                !result.ok && (
                  <p key={index} role="alert" className="text-sm text-red-700">
                    {result.message}
                  </p>
                )
            )}
          </form>
        ))}
    </section>
  )
}

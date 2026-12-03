"use client"

import { useActionState } from "react"
import { resolveReport, retryEmail, setProfileHidden } from "./actions"

const input =
  "min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-500"
const action =
  "rounded-full border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"

export function HideForm({ id, hidden }: { id: string; hidden: boolean }) {
  const [error, formAction, pending] = useActionState(setProfileHidden, null)
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="hide" value={hidden ? "false" : "true"} />
      <div className="flex gap-2">
        <input
          name="reason"
          required
          minLength={5}
          maxLength={500}
          placeholder="Reason"
          aria-label="Reason"
          className={input}
        />
        <button disabled={pending} className={action}>
          {hidden ? "Show" : "Hide"}
        </button>
      </div>
      {error && (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      )}
    </form>
  )
}

export function ResolveForm({ id }: { id: string }) {
  const [error, formAction, pending] = useActionState(resolveReport, null)
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <input
          name="resolution"
          required
          minLength={5}
          maxLength={500}
          placeholder="What was done"
          aria-label="What was done"
          className={input}
        />
        <button disabled={pending} className={action}>
          Close report
        </button>
      </div>
      {error && (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      )}
    </form>
  )
}

export function RetryEmailForm({ id }: { id: string }) {
  const [error, formAction, pending] = useActionState(retryEmail, null)
  return (
    <form action={formAction} className="mt-2 flex items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className={action}>
        {pending ? "Queuing…" : "Send again"}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      )}
    </form>
  )
}

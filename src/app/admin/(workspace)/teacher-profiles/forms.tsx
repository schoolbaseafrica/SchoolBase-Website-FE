"use client"

import { useActionState } from "react"
import {
  confirmNoRefund,
  decideVerification,
  refundGift,
  releasePayout,
  resolveReport,
  retryEmail,
  setPostsPerDay,
  setProfileHidden,
  setTeacherPostLimit,
} from "./actions"

const input =
  "min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-500"
const action =
  "rounded-full border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"

/** Hide or show a whole profile, or (`kind="post"`) one post. */
export function HideForm({
  id,
  hidden,
  kind = "profile",
}: {
  id: string
  hidden: boolean
  kind?: "profile" | "post"
}) {
  const [error, formAction, pending] = useActionState(setProfileHidden, null)
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={kind} />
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
          {kind === "post" ? " post" : ""}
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

/** The daily post limit for every teacher. */
export function PostsPerDayForm({ current }: { current: number }) {
  const [error, formAction, pending] = useActionState(setPostsPerDay, null)
  return (
    <form action={formAction} className="mt-3 flex max-w-xl flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <label className="flex items-center gap-2 text-sm">
          Posts per day
          <input
            name="posts_per_day"
            type="number"
            min={0}
            max={20}
            required
            defaultValue={current}
            className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-500"
          />
        </label>
        <input
          name="reason"
          required
          minLength={5}
          maxLength={500}
          placeholder="Reason"
          aria-label="Reason for the change"
          className={input}
        />
        <button disabled={pending} className={action}>
          Save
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

/** One teacher's own daily post limit; "Default" follows the setting for everyone. */
export function TeacherPostLimitForm({
  id,
  current,
}: {
  id: string
  current: number | null
}) {
  const [error, formAction, pending] = useActionState(setTeacherPostLimit, null)
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <select
          name="posts_per_day"
          defaultValue={current === null ? "" : String(current)}
          aria-label="Post limit"
          className="rounded-lg border border-slate-300 px-2 py-2 text-sm"
        >
          <option value="">Default limit</option>
          <option value="0">0 (no posting)</option>
          {Array.from({ length: 20 }, (_, index) => index + 1).map((value) => (
            <option key={value} value={value}>
              {value} a day
            </option>
          ))}
        </select>
        <input
          name="reason"
          required
          minLength={5}
          maxLength={500}
          placeholder="Reason"
          aria-label="Reason for the post limit"
          className={input}
        />
        <button disabled={pending} className={action}>
          Set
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

/** Approve (optional note) or reject (reason the teacher sees) a verification request. */
export function VerificationDecisionForm({ teacherId }: { teacherId: string }) {
  const [error, formAction, pending] = useActionState(decideVerification, null)
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="teacher_id" value={teacherId} />
      <div className="flex flex-wrap gap-2">
        <input
          name="text"
          maxLength={500}
          placeholder="Reason (needed to reject; the teacher sees it)"
          aria-label="Reason or note"
          className={input}
        />
        <button name="decision" value="approve" disabled={pending} className={action}>
          Approve
        </button>
        <button name="decision" value="reject" disabled={pending} className={action}>
          Reject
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

/** Take back a verification granted in error; the teacher sees the reason and can apply again. */
export function RevokeVerificationForm({ teacherId }: { teacherId: string }) {
  const [error, formAction, pending] = useActionState(decideVerification, null)
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="teacher_id" value={teacherId} />
      <input type="hidden" name="decision" value="revoke" />
      <div className="flex gap-2">
        <input
          name="text"
          required
          minLength={5}
          maxLength={500}
          placeholder="Reason"
          aria-label="Reason for removing verification"
          className={input}
        />
        <button disabled={pending} className={action}>
          Unverify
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

/** One reason box and a button, for money decisions that are recorded against the operator. */
function ReasonForm({
  action: run,
  hidden,
  placeholder,
  label,
  confirmText,
}: {
  action: (state: string | null, form: FormData) => Promise<string | null>
  hidden: Record<string, string>
  placeholder: string
  label: string
  confirmText?: string
}) {
  const [error, formAction, pending] = useActionState(run, null)
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (confirmText && !confirm(confirmText)) event.preventDefault()
      }}
      className="flex flex-col gap-1"
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="flex gap-2">
        <input
          name="reason"
          required
          minLength={5}
          maxLength={500}
          placeholder={placeholder}
          aria-label={placeholder}
          className={input}
        />
        <button disabled={pending} className={action}>
          {label}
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

export function RefundGiftForm({ id, amount }: { id: string; amount: string }) {
  return (
    <ReasonForm
      action={refundGift}
      hidden={{ id }}
      placeholder="Reason for the refund"
      label="Refund"
      confirmText={`Refund ${amount} to the supporter through Paystack? This can’t be undone.`}
    />
  )
}

export function ReleasePayoutForm({ teacherId }: { teacherId: string }) {
  return (
    <ReasonForm
      action={releasePayout}
      hidden={{ teacher_id: teacherId }}
      placeholder="What you checked"
      label="Release payouts"
    />
  )
}

export function ConfirmNoRefundForm({ id }: { id: string }) {
  return (
    <ReasonForm
      action={confirmNoRefund}
      hidden={{ id }}
      placeholder="What you checked in the Paystack dashboard"
      label="Confirm no refund was made"
      confirmText="Only confirm this if the Paystack dashboard shows no refund at all for this payment. It allows the gift to be refunded again."
    />
  )
}

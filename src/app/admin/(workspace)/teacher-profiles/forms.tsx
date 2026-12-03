"use client"

import { useActionState } from "react"
import {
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

"use client"

import { useActionState, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import {
  confirmFollow,
  followTeacher,
  likePost,
  reportProfile,
  startGift,
  unsubscribe,
} from "./actions"

export const field =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-red-500"
export const button =
  "rounded-full bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-60"

function Message({ result }: { result: { ok: boolean; message: string } | null }) {
  if (!result) return null
  return (
    <p
      role={result.ok ? "status" : "alert"}
      className={`mt-4 rounded-xl px-4 py-3 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}
    >
      {result.message}
    </p>
  )
}

export function FollowForm({ handle }: { handle: string }) {
  const [result, action, pending] = useActionState(followTeacher, null)
  if (result?.ok) return <Message result={result} />
  const thisYear = new Date().getFullYear()
  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="handle" value={handle} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Your name
          <input
            name="name"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            className={field}
          />
        </label>
        <label className="text-sm font-semibold">
          Email
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className={field}
          />
        </label>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold">
          When were you at the school?{" "}
          <span className="font-normal text-slate-500">(optional)</span>
        </legend>
        <div className="mt-1 grid grid-cols-2 gap-4">
          <label className="text-sm text-slate-600">
            From
            <input
              name="start_year"
              type="number"
              inputMode="numeric"
              min={1940}
              max={thisYear}
              placeholder="e.g. 2015"
              className={field}
            />
          </label>
          <label className="text-sm text-slate-600">
            To
            <input
              name="end_year"
              type="number"
              inputMode="numeric"
              min={1940}
              max={thisYear + 10}
              placeholder="e.g. 2021"
              className={field}
            />
          </label>
        </div>
      </fieldset>
      <button disabled={pending} className={button}>
        {pending ? "Sending…" : "Follow"}
      </button>
      <Message result={result} />
    </form>
  )
}

/**
 * The follow box. A visitor who already follows (from this browser) or the teacher themself sees a
 * note instead of the form; someone else on a shared device can still follow with their email.
 */
export function FollowSection({
  handle,
  name,
  viewer,
}: {
  handle: string
  name: string
  viewer: "owner" | "following" | "visitor"
}) {
  const [showForm, setShowForm] = useState(false)
  if (viewer === "owner")
    return (
      <div role="status" className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-slate-700">
        This is your page. Visitors see a Follow form here.{" "}
        <a href="/teacher/profile" className="font-semibold text-red-700 hover:underline">
          Edit your profile →
        </a>
      </div>
    )
  if (viewer === "following" && !showForm)
    return (
      <div role="status" className="mt-5 rounded-xl bg-green-50 px-4 py-3 text-green-800">
        <p>
          <strong>You’re following {name}.</strong> We’ll email you when they share
          something. To stop, use the unsubscribe link in any of those emails.
        </p>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="mt-2 text-sm text-green-900 underline"
        >
          Follow with a different email
        </button>
      </div>
    )
  return <FollowForm handle={handle} />
}

export function ReportForm({ handle, postId }: { handle: string; postId?: string }) {
  const [open, setOpen] = useState(false)
  const [result, action, pending] = useActionState(reportProfile, null)
  if (result?.ok) return <Message result={result} />
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="underline hover:text-slate-700"
      >
        {postId ? "Report this post" : "Report this profile"}
      </button>
    )
  return (
    <form
      action={action}
      className="w-full max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-left"
    >
      <input type="hidden" name="handle" value={handle} />
      {postId && <input type="hidden" name="post_id" value={postId} />}
      <label className="block text-sm font-semibold text-slate-800">
        {postId ? "What’s wrong with this post?" : "What’s wrong with this profile?"}
        <textarea
          name="reason"
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          className={field}
        />
      </label>
      <label className="block text-sm font-semibold text-slate-800">
        Your email{" "}
        <span className="font-normal text-slate-500">
          (optional, if we may contact you)
        </span>
        <input name="email" type="email" maxLength={254} className={field} />
      </label>
      <div className="flex gap-3">
        <button disabled={pending} className={button}>
          {pending ? "Sending…" : "Send report"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-sm underline"
        >
          Cancel
        </button>
      </div>
      <Message result={result} />
    </form>
  )
}

export function ConfirmFollowForm({ token }: { token: string }) {
  const [result, action, pending] = useActionState(confirmFollow, null)
  if (result?.ok) {
    const [name, handle] = result.message.split("|")
    return (
      <div role="status">
        <p className="text-lg text-slate-800">
          You’re now following <strong>{name}</strong>. We’ll email you when they share
          something.
        </p>
        <a
          href={`/profile/${handle}`}
          className="mt-4 inline-block font-semibold text-red-700 hover:underline"
        >
          See {name}’s profile →
        </a>
      </div>
    )
  }
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <button disabled={pending} className={button}>
        {pending ? "Confirming…" : "Confirm I want to follow"}
      </button>
      <Message result={result} />
    </form>
  )
}

export function UnsubscribeForm({
  follower,
  signature,
}: {
  follower: string
  signature: string
}) {
  const [result, action, pending] = useActionState(unsubscribe, null)
  if (result?.ok) return <Message result={result} />
  return (
    <form action={action}>
      <input type="hidden" name="follower" value={follower} />
      <input type="hidden" name="signature" value={signature} />
      <button disabled={pending} className={button}>
        {pending ? "Unsubscribing…" : "Unsubscribe"}
      </button>
      <Message result={result} />
    </form>
  )
}

export function LikeForm({
  post,
  follower,
  signature,
}: {
  post: string
  follower: string
  signature: string
}) {
  const [result, action, pending] = useActionState(likePost, null)
  if (result?.ok) {
    const [name, handle, postId] = result.message.split("|")
    return (
      <div role="status">
        <p className="text-lg text-slate-800">
          You liked <strong>{name}</strong>’s post. Thank you for the encouragement!
        </p>
        <a
          href={`/profile/${handle}#post-${postId}`}
          className="mt-4 inline-block font-semibold text-red-700 hover:underline"
        >
          See it on {name}’s page →
        </a>
      </div>
    )
  }
  return (
    <form action={action}>
      <input type="hidden" name="post" value={post} />
      <input type="hidden" name="follower" value={follower} />
      <input type="hidden" name="signature" value={signature} />
      <button disabled={pending} className={button}>
        {pending ? "Liking…" : "Like this post"}
      </button>
      <Message result={result} />
    </form>
  )
}

const PRESETS = [500, 1000, 2000, 5000]

/** Give money to a teacher; paid on Paystack's own page, straight to the teacher's account. */
export function SupportForm({
  handle,
  name,
  verified,
}: {
  handle: string
  name: string
  verified: boolean
}) {
  const [result, action, pending] = useActionState(startGift, null)
  const [amount, setAmount] = useState("1000")
  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="handle" value={handle} />
      <fieldset>
        <legend className="text-sm font-semibold">Amount</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {[...PRESETS.map(String), "other"].map((value) => (
            <label
              key={value}
              className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${amount === value ? "border-red-600 bg-red-50 text-red-800" : "border-slate-300"}`}
            >
              <input
                type="radio"
                name="amount"
                value={value}
                checked={amount === value}
                onChange={() => setAmount(value)}
                className="sr-only"
              />
              {value === "other" ? "Other" : `₦${Number(value).toLocaleString("en-NG")}`}
            </label>
          ))}
        </div>
        {amount === "other" && (
          <label className="mt-3 block text-sm text-slate-600">
            Amount in naira (₦200 to ₦500,000)
            <input
              name="other_amount"
              required
              inputMode="numeric"
              pattern="[0-9,]{3,7}"
              className={field}
            />
          </label>
        )}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Your name <span className="font-normal text-slate-500">(optional)</span>
          <input name="name" maxLength={80} autoComplete="name" className={field} />
        </label>
        <label className="text-sm font-semibold">
          Your email <span className="font-normal text-slate-500">(for the receipt)</span>
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className={field}
          />
        </label>
      </div>
      <label className="block text-sm font-semibold">
        A message for {name}{" "}
        <span className="font-normal text-slate-500">(optional)</span>
        <textarea name="message" maxLength={280} rows={2} className={field} />
      </label>
      {!verified && (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {name} isn’t verified yet. Your gift is held safely until SchoolBase checks who
          they are, and refunded if they never are.
        </p>
      )}
      <button disabled={pending} className={button}>
        {pending ? "Opening Paystack…" : "Give with Paystack"}
      </button>
      <p className="text-xs text-slate-500">
        You pay on Paystack’s secure page. The money goes to {name}’s bank account;
        SchoolBase takes nothing.
      </p>
      <Message result={result} />
    </form>
  )
}

const noSubscribe = () => () => {}

/**
 * Support sits in the page header, opposite the logo: always in view, out of the way of the
 * teacher's posts. It opens the gift form in a dialog (Escape or a click outside closes it).
 */
export function SupportButton({
  handle,
  name,
  verified,
}: {
  handle: string
  name: string
  verified: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  // The header slot exists only in the browser; on the server (and first paint) this is null.
  const slot = useSyncExternalStore(
    noSubscribe,
    () => document.getElementById("header-actions"),
    () => null
  )
  const first = name.split(" ")[0]
  return (
    <>
      {slot &&
        createPortal(
          <button
            type="button"
            onClick={() => dialog.current?.showModal()}
            aria-haspopup="dialog"
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700"
          >
            <span aria-hidden>♥</span> Support
            <span className="hidden sm:inline"> {first}</span>
          </button>,
          slot
        )}
      <dialog
        ref={dialog}
        aria-labelledby="support-heading"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close()
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/40"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="support-heading" className="text-xl font-bold">
              Support {name}
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="rounded-full border border-slate-300 px-3 py-1 text-sm font-semibold hover:bg-slate-50"
            >
              Close
            </button>
          </div>
          <p className="mt-1 text-slate-600">
            Say thank you with a gift that goes straight to {name}.
          </p>
          <SupportForm handle={handle} name={name} verified={verified} />
        </div>
      </dialog>
    </>
  )
}

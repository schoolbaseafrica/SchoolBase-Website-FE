"use client"

import { useEffect, useState } from "react"

/**
 * A workspace page failed. The layout and the page load together, so a page can
 * fail on an ended session (expired, stale tab, signed out elsewhere, revoked)
 * before the layout's own redirect runs. Ask whether the sign-in still holds:
 * if not, go to the sign-in page; if it does, offer to try again.
 */
export default function WorkspaceError({ retry }: { error: Error; retry: () => void }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch("/admin/session", { cache: "no-store", credentials: "same-origin" })
      .then((res) => {
        if (cancelled) return
        if (res.status === 401) window.location.replace("/admin/login?expired=1")
        else setSignedIn(true)
      })
      .catch(() => {
        if (!cancelled) setSignedIn(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (signedIn === null)
    return <p className="p-8 text-slate-600">Checking your sign-in…</p>
  return (
    <div role="alert" className="max-w-xl p-8">
      <h1 className="text-2xl font-bold">This page could not load</h1>
      <p className="mt-2 text-slate-600">
        The platform service did not answer in time. Try again in a moment.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700"
      >
        Try again
      </button>
    </div>
  )
}

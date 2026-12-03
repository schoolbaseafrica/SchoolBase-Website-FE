"use client"

import { useEffect, useRef } from "react"

/**
 * The teacher's profile and sharing tools, kept out of the way of their posts: a button fixed at
 * the bottom left opens a drawer from the left. A native dialog, so focus stays inside it and
 * Escape closes it. It opens by itself while the profile still needs setting up.
 */
export function ProfileDrawer({
  name,
  photo,
  openAtStart,
  children,
}: {
  name: string | null
  photo: string | null
  openAtStart: boolean
  children: React.ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (openAtStart && !dialog.current?.open) dialog.current?.showModal()
  }, [openAtStart])
  const initials =
    (name ?? "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pr-4 pl-1.5 shadow-lg hover:bg-slate-50"
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden
            className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-red-700"
          >
            {initials}
          </span>
        )}
        <span className="truncate text-sm font-semibold">Profile &amp; sharing</span>
      </button>

      <dialog
        ref={dialog}
        aria-label="Your profile and sharing"
        onClick={(event) => {
          // A click on the dimmed backdrop (the dialog itself, outside its panel) closes it.
          if (event.target === dialog.current) dialog.current.close()
        }}
        className="m-0 h-dvh max-h-none w-full max-w-xl overflow-y-auto bg-slate-50 p-0 shadow-2xl backdrop:bg-slate-900/40"
      >
        <div className="min-h-full p-4 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold">Profile &amp; sharing</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              Close
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  )
}

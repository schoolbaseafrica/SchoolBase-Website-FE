"use client"

import Link from "next/link"
import { useActionState } from "react"
import { finishLink } from "../actions"
import { button } from "../../profile/forms"

export function VerifyForm({ token }: { token: string }) {
  const [error, action, pending] = useActionState(finishLink, null)
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <button disabled={pending} className={button}>
        {pending ? "Signing in…" : "Continue"}
      </button>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}{" "}
          <Link href="/teacher" className="font-semibold underline">
            Get a new link
          </Link>
        </p>
      )}
    </form>
  )
}

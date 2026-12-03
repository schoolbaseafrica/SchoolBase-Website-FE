"use client"

import { useActionState } from "react"
import { startSignIn, type SignInState } from "./actions"
import { button, field } from "../profile/forms"

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(startSignIn, {
    step: "email",
  })
  if (state.step === "link")
    return (
      <div role="status">
        <h2 className="text-xl font-bold">Check your email</h2>
        <p className="mt-2 text-slate-600">
          We sent a link to <strong>{state.email}</strong>. Open it to confirm your email
          and set up your profile. It works for one hour.
        </p>
        <form action={action} className="mt-4">
          <button
            name="intent"
            value="restart"
            className="text-sm font-semibold text-red-700 underline"
          >
            Use a different email
          </button>
        </form>
      </div>
    )
  if (state.step === "code")
    return (
      <form action={action} className="space-y-4">
        <h2 className="text-xl font-bold">Enter your code</h2>
        <p className="text-slate-600">
          We sent a six-digit code to <strong>{state.email}</strong>. It works for 15
          minutes.
        </p>
        <label className="block text-sm font-semibold">
          Code
          <input
            name="code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            className={`${field} tracking-[0.4em]`}
          />
        </label>
        {state.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button name="intent" value="code" disabled={pending} className={button}>
            {pending ? "Checking…" : "Sign in"}
          </button>
          <button
            name="intent"
            value="restart"
            formNoValidate
            className="text-sm font-semibold text-red-700 underline"
          >
            Start again
          </button>
        </div>
      </form>
    )
  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm font-semibold">
        Your email
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className={field}
        />
      </label>
      <p className="text-sm text-slate-500">
        New here? We’ll email you a link to set up your profile. Already have one? We’ll
        email you a sign-in code.
      </p>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button disabled={pending} className={button}>
        {pending ? "Sending…" : "Continue"}
      </button>
    </form>
  )
}

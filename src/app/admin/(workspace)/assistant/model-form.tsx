"use client"

import { useActionState } from "react"
import { setAgentModel } from "@/app/admin/actions"

const field =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-red-500"

/** A platform admin changes the assistant's model for every school, with a reason. */
export function AgentModelForm({
  models,
  efforts,
  current,
}: {
  models: Array<{ value: string; label: string }>
  efforts: string[]
  current: { model: string; effort: string } | null
}) {
  const [message, action, pending] = useActionState(setAgentModel, null)
  return (
    <form
      action={action}
      className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
    >
      <h2 className="text-xl font-bold">Change the model</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Model
          <select
            name="model"
            required
            defaultValue={current?.model ?? models[0]?.value}
            className={field}
          >
            {models.map((model) => (
              <option key={model.value} value={model.value}>
                {model.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Effort
          <select
            name="effort"
            required
            defaultValue={current?.effort ?? "medium"}
            className={field}
          >
            {efforts.map((effort) => (
              <option key={effort} value={effort}>
                {effort[0].toUpperCase() + effort.slice(1)}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-slate-500">
            Higher effort thinks longer and costs more. The evaluation used medium.
          </span>
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Reason
        <textarea name="reason" required maxLength={1000} rows={2} className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button
          disabled={pending}
          className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save for every school"}
        </button>
        {message && (
          <p role="status" className="text-sm text-slate-700">
            {message}
          </p>
        )}
      </div>
    </form>
  )
}

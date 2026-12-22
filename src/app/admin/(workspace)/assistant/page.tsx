import type { Metadata } from "next"
import { formatTime, platformRequest, type AgentModelPage } from "@/lib/platform-admin"
import { AgentModelForm } from "./model-form"

export const metadata: Metadata = {
  title: "AI assistant",
  robots: { index: false, follow: false },
}

const dollars = (value: number) =>
  `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/**
 * The AI assistant's model, one choice for every school. Schools never see
 * this list: each school only has the assistant switched on or off.
 */
export default async function Page() {
  const [me, data] = await Promise.all([
    platformRequest<{ role: string }>("/operators/me"),
    platformRequest<AgentModelPage>("/agent-model").catch(() => null),
  ])
  if (!data)
    return (
      <p role="alert">
        The assistant&apos;s model could not be loaded. Reload and try again.
      </p>
    )
  const label = (model: string) =>
    data.models.find((item) => item.model === model)?.label ?? model
  const providerOf = (model: string) =>
    data.models.find((item) => item.model === model)?.provider === "openai"
      ? ("openai" as const)
      : ("anthropic" as const)
  return (
    <section className="max-w-5xl">
      <h1 className="text-3xl font-bold">AI assistant</h1>
      <p className="mt-2 text-slate-600">
        The model the assistant uses at every school with the assistant switched on.
        Schools see only whether they have the assistant, never the model. Each listed
        model passed the assistant&apos;s evaluation set. Every school&apos;s calls go
        through the platform with SchoolBase&apos;s own key; schools never hold one.
      </p>
      <p className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        {(["anthropic", "openai"] as const).map((provider) => (
          <span
            key={provider}
            className={`rounded-full px-3 py-1 ${data.keys[provider] ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}
          >
            {provider === "anthropic" ? "Anthropic" : "OpenAI"} key:{" "}
            {data.keys[provider] ? "set" : "not set"}
          </span>
        ))}
      </p>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          In use
        </h2>
        {data.current ? (
          <>
            <p className="mt-2 text-xl font-bold">
              {label(data.current.model)}{" "}
              <span className="text-base font-medium text-slate-500">
                · {data.current.effort} effort
              </span>
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Chosen by {data.current.updated_by ?? "an operator"},{" "}
              {formatTime(data.current.updated_at)}: {data.current.reason}
            </p>
            {!data.keys[providerOf(data.current.model)] && (
              <p role="alert" className="mt-2 text-sm font-semibold text-amber-800">
                SchoolBase&apos;s key for this model&apos;s provider is not set on the
                platform, so the assistant refuses at every school. Add it in the
                platform&apos;s settings.
              </p>
            )}
          </>
        ) : (
          <p className="mt-2 text-amber-800">
            No model chosen yet. Until one is, the assistant refuses at every school.
          </p>
        )}
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <caption className="p-4 text-left text-sm text-slate-600">
            Prices are US dollars per million tokens. Evaluation: 27 runs over 9 cases, up
            to a class of forty (22 Dec 2026). A class of forty is one run.
          </caption>
          <thead className="border-y border-slate-200 bg-slate-50">
            <tr>
              <th className="p-4">Model</th>
              <th className="p-4">Price in / out</th>
              <th className="p-4">Runs passing every check</th>
              <th className="p-4">Quality checks</th>
              <th className="p-4">Cost of 27 runs</th>
              <th className="p-4">Slowest runs (p90)</th>
            </tr>
          </thead>
          <tbody>
            {data.models.map((model) => (
              <tr
                key={model.model}
                className={`border-b border-slate-100 last:border-0 ${data.current?.model === model.model ? "bg-emerald-50/60" : ""}`}
              >
                <td className="p-4 font-semibold">
                  {model.label}
                  {data.current?.model === model.model && (
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
                      In use
                    </span>
                  )}
                </td>
                <td className="p-4">
                  {dollars(model.input_per_million)} / {dollars(model.output_per_million)}
                </td>
                <td className="p-4">{model.evaluation.hard_checks}</td>
                <td className="p-4">{model.evaluation.soft_checks}</td>
                <td className="p-4">{dollars(model.evaluation.cost_of_27_runs)}</td>
                <td className="p-4">{model.evaluation.p90_seconds.toFixed(0)}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {me.role === "platform_admin" ? (
        <AgentModelForm
          models={data.models.map((model) => ({
            value: model.model,
            label: model.label,
          }))}
          efforts={data.efforts}
          current={data.current}
        />
      ) : (
        <p className="mt-6 text-sm text-slate-600">
          Only a Platform admin can change the model.
        </p>
      )}

      <h2 className="mt-10 text-xl font-bold">Changes</h2>
      {data.history.length ? (
        <ul className="mt-3 space-y-2 text-sm">
          {data.history.map((event) => (
            <li
              key={`${event.occurred_at}-${event.after_value.model}`}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <span className="font-semibold">
                {event.before_value
                  ? `${label(event.before_value.model)} (${event.before_value.effort})`
                  : "None"}{" "}
                → {label(event.after_value.model)} ({event.after_value.effort})
              </span>
              <span className="block text-slate-600">
                {event.actor ?? "An operator"}, {formatTime(event.occurred_at)}:{" "}
                {event.reason}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-600">No changes yet.</p>
      )}
    </section>
  )
}

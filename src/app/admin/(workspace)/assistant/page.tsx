import type { Metadata } from "next"
import {
  formatTime,
  naira,
  platformRequest,
  type AgentAllowancePage,
  type AgentModelPage,
  type AgentPilotPage,
} from "@/lib/platform-admin"
import { GrantForm, TopupPriceForm } from "./allowance-forms"
import { AgentModelForm } from "./model-form"

export const metadata: Metadata = {
  title: "AI assistant",
  robots: { index: false, follow: false },
}

const dollars = (value: number) =>
  `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Spend as recorded: cents, or up to six decimals under a dollar so small spend shows. Never rounded up. */
const spend = (value: number) =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: value > 0 && value < 1 ? 6 : 2,
    roundingMode: "trunc",
  })}`

/** The share used, never rounded up: one decimal from 1%, up to four below it. */
const share = (spent: number, allowance: number) => {
  const value = Math.min(100, (spent / allowance) * 100)
  return {
    value,
    label: `${value.toLocaleString("en-US", { maximumFractionDigits: value >= 1 ? 1 : 4, roundingMode: "trunc" })}%`,
  }
}

const lagosToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date())

/** The last day an allowance counts: the day before it stops. */
const lastDay = (endsBefore: string) =>
  new Date(Date.parse(`${endsBefore}T00:00:00Z`) - 86_400_000).toLocaleDateString(
    "en-GB",
    { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }
  )

const priceText = (price: {
  price_kobo: number
  vat_rate_bp: number
  budget_usd: number
}) =>
  `${naira(price.price_kobo)} with ${price.vat_rate_bp / 100}% VAT included, buying ${dollars(price.budget_usd)} of model use`

/**
 * The AI assistant's model, one choice for every school. Schools never see
 * this list: each school only has the assistant switched on or off.
 */
export default async function Page() {
  const [me, data, allowance, pilot] = await Promise.all([
    platformRequest<{ role: string }>("/operators/me"),
    platformRequest<AgentModelPage>("/agent-model").catch(() => null),
    platformRequest<AgentAllowancePage>("/agent-allowance").catch(() => null),
    platformRequest<AgentPilotPage>("/agent-pilot").catch(() => null),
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

      <h2 className="mt-10 text-xl font-bold">Model changes</h2>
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

      <h2 className="mt-12 text-2xl font-bold">Allowances and top-ups</h2>
      <p className="mt-2 text-slate-600">
        A school uses the assistant only from an allowance: a top-up it buys, or one given
        here. Each counts from the start of its term until the next term begins. Schools
        see only the percentage used. A call starts while any allowance is left, so a
        school can go over by at most one call; SchoolBase bears that.
      </p>
      {allowance ? (
        <AllowanceSection
          data={allowance}
          admin={me.role === "platform_admin"}
          today={lagosToday()}
        />
      ) : (
        <p role="alert" className="mt-3">
          Allowances could not be loaded. Reload and try again.
        </p>
      )}

      <h2 className="mt-10 text-xl font-bold">Pilot results</h2>
      <p className="mt-2 text-slate-600">
        What staff did with the assistant&apos;s drafts over each school&apos;s last 30
        days. A kind passes once at least 20 drafts were decided and 70% of all drafts
        made, including any still waiting, were approved unchanged or with under 30% of
        their characters changed. Schools send numbers only, once an hour.
      </p>
      {pilot ? (
        <PilotSection rows={pilot.schools} />
      ) : (
        <p role="alert" className="mt-3">
          Pilot results could not be loaded. Reload and try again.
        </p>
      )}
    </section>
  )
}

function AllowanceSection({
  data,
  admin,
  today,
}: {
  data: AgentAllowancePage
  admin: boolean
  today: string
}) {
  return (
    <>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Top-up price
        </h3>
        {data.price ? (
          <>
            <p className="mt-2 text-xl font-bold">{priceText(data.price)}</p>
            <p className="mt-1 text-sm text-slate-600">
              Set by {data.price.updated_by ?? "an operator"},{" "}
              {formatTime(data.price.updated_at)}: {data.price.reason}
            </p>
          </>
        ) : (
          <p className="mt-2 text-amber-800">
            No price set yet. Until one is, schools cannot buy a top-up.
          </p>
        )}
      </div>
      {admin ? (
        <TopupPriceForm current={data.price} />
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          Only a Platform admin can set the price or give allowances.
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <caption className="p-4 text-left text-sm text-slate-600">
            Schools with the assistant on, and the allowance counting today. A bought
            top-up counts once its invoice is paid.
          </caption>
          <thead className="border-y border-slate-200 bg-slate-50">
            <tr>
              <th className="p-4">School</th>
              <th className="p-4">Allowance</th>
              <th className="p-4">Used</th>
              <th className="p-4">Counts until</th>
            </tr>
          </thead>
          <tbody>
            {data.schools.map((school) => (
              <tr key={school.slug} className="border-b border-slate-100 last:border-0">
                <td className="p-4 font-semibold">{school.name}</td>
                <td className="p-4">
                  {school.allowance_usd > 0 ? dollars(school.allowance_usd) : "None"}
                </td>
                <td className="p-4">
                  {spend(school.spent_usd)}
                  {school.allowance_usd > 0 && (
                    <UsedBar {...share(school.spent_usd, school.allowance_usd)} />
                  )}
                </td>
                <td className="p-4">
                  {school.ends_before ? lastDay(school.ends_before) : "—"}
                </td>
              </tr>
            ))}
            {!data.schools.length && (
              <tr>
                <td className="p-4 text-slate-600" colSpan={4}>
                  No school has the assistant switched on.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {admin && <GrantForm schools={data.schools} today={today} />}

      <h3 className="mt-8 text-lg font-bold">Recent allowances</h3>
      {data.grants.length ? (
        <ul className="mt-3 space-y-2 text-sm">
          {data.grants.map((grant) => (
            <li
              key={grant.id}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <span className="font-semibold">
                {grant.school}: {dollars(grant.budget_usd)}, {grant.starts_on} to{" "}
                {lastDay(grant.ends_before)}
              </span>
              <span className="block text-slate-600">
                {grant.invoice_id
                  ? `Top-up bought${grant.term_label ? ` for ${grant.term_label}` : ""}, invoice ${grant.invoice_number ?? ""}`
                  : `Given by ${grant.granted_by ?? "an operator"}: ${grant.reason ?? ""}`}
                , {formatTime(grant.created_at)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-600">No allowances yet.</p>
      )}

      <h3 className="mt-8 text-lg font-bold">Price changes</h3>
      {data.history.length ? (
        <ul className="mt-3 space-y-2 text-sm">
          {data.history.map((event) => (
            <li
              key={event.occurred_at}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <span className="font-semibold">
                {event.before_value ? priceText(event.before_value) : "None"} →{" "}
                {priceText(event.after_value)}
              </span>
              <span className="block text-slate-600">
                {event.actor ?? "An operator"}, {formatTime(event.occurred_at)}:{" "}
                {event.reason}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-600">No price set yet.</p>
      )}
    </>
  )
}

const KIND_LABELS: Record<string, string> = {
  report_remark: "Report remarks",
  event_notice: "Notices",
  lesson_note: "Lesson notes",
  assignment: "Assignments",
  cbt_question: "Test questions",
  fee_draft: "Fees and discounts",
}

const kindLabel = (kind: string) => KIND_LABELS[kind] ?? kind.replaceAll("_", " ")

const VERDICTS: Record<string, { label: string; className: string }> = {
  pass: { label: "Passes", className: "bg-emerald-100 text-emerald-900" },
  not_yet: { label: "Not yet", className: "bg-amber-100 text-amber-900" },
  too_few: { label: "Too few drafts", className: "bg-slate-100 text-slate-700" },
}

const reviewTime = (seconds: number | null) =>
  seconds === null
    ? "—"
    : seconds < 90
      ? `${seconds}s`
      : `${Math.round(seconds / 60).toLocaleString("en-US")} min`

function PilotSection({ rows }: { rows: AgentPilotPage["schools"] }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <caption className="p-4 text-left text-sm text-slate-600">
          Approved counts include any that failed to save. Small edits include drafts
          approved unchanged. Time saved is an estimate: typing at 30 words a minute, less
          review time.
        </caption>
        <thead className="border-y border-slate-200 bg-slate-50">
          <tr>
            <th className="p-4">School</th>
            <th className="p-4">Kind</th>
            <th className="p-4">Drafts made</th>
            <th className="p-4">Approved</th>
            <th className="p-4">Small edits</th>
            <th className="p-4">Rejected</th>
            <th className="p-4">Review time</th>
            <th className="p-4">Model cost</th>
            <th className="p-4">Time saved</th>
            <th className="p-4">Result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const verdict = VERDICTS[row.verdict] ?? VERDICTS.too_few
            return (
              <tr
                key={`${row.school_slug}-${row.kind}`}
                className="border-b border-slate-100 last:border-0"
              >
                <td className="p-4 font-semibold">{row.school_name}</td>
                <td className="p-4">{kindLabel(row.kind)}</td>
                <td className="p-4">{row.drafts.toLocaleString("en-US")}</td>
                <td className="p-4">
                  {row.approved.toLocaleString("en-US")}
                  {row.save_failures > 0 && (
                    <span className="block text-xs text-red-700">
                      {row.save_failures} failed to save
                    </span>
                  )}
                </td>
                <td className="p-4">{row.small_edits.toLocaleString("en-US")}</td>
                <td className="p-4">{row.rejected.toLocaleString("en-US")}</td>
                <td className="p-4">{reviewTime(row.median_review_seconds)}</td>
                <td className="p-4">{spend(row.cost_usd)}</td>
                <td className="p-4">
                  {Math.round(row.estimated_minutes_saved).toLocaleString("en-US")} min
                </td>
                <td className="p-4">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${verdict.className}`}
                  >
                    {verdict.label}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {formatTime(row.reported_at)}
                  </span>
                </td>
              </tr>
            )
          })}
          {!rows.length && (
            <tr>
              <td className="p-4 text-slate-600" colSpan={10}>
                No school has sent pilot results yet. A school sends them once its staff
                have used the assistant.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function UsedBar({ value, label }: { value: number; label: string }) {
  return (
    <span className="mt-1 flex items-center gap-2">
      <span
        role="progressbar"
        aria-label="Allowance used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={label}
        className="block h-1.5 w-28 overflow-hidden rounded-full bg-slate-200"
      >
        <span
          className={`block h-full rounded-full ${value >= 75 ? "bg-amber-500" : "bg-red-600"}`}
          style={{ width: `${value}%` }}
        />
      </span>
      <span className="text-xs text-slate-600">{label}</span>
    </span>
  )
}

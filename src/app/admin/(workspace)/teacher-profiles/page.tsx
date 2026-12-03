import Link from "next/link"
import type { Metadata } from "next"
import { formatTime, platformRequest } from "@/lib/platform-admin"
import { profileRequest } from "@/lib/teacher-profile"
import { HideForm, ResolveForm, RetryEmailForm } from "./forms"

export const metadata: Metadata = {
  title: "Teacher profiles",
  robots: { index: false, follow: false },
}

type Profile = {
  id: string
  handle: string | null
  full_name: string | null
  email: string
  current_school: string | null
  created_at: string
  hidden_at: string | null
  hidden_reason: string | null
  follower_count: number
  open_reports: number
}
type Emails = {
  waiting: number
  oldest: string | null
  stuck: boolean
  last_error: string | null
  failed: {
    id: string
    to_email: string
    subject: string
    attempts: number
    failure_reason: string
    failed_at: string
    expired: boolean
  }[]
}
type Report = {
  id: string
  reason: string
  reporter_email: string | null
  created_at: string
  handle: string | null
  full_name: string | null
  hidden_at: string | null
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>
}) {
  const params = await searchParams
  const q = typeof params.q === "string" ? params.q.slice(0, 80) : ""
  const page = typeof params.page === "string" ? params.page : "1"
  const me = await platformRequest<{ email: string; role: string }>("/operators/me")
  const canChange = me.role === "operator" || me.role === "platform_admin"
  let profiles: { profiles: Profile[]; total: number; page: number; page_size: number }
  let reports: Report[]
  let emails: Emails
  try {
    ;[profiles, reports, emails] = await Promise.all([
      profileRequest<typeof profiles>("/admin/profiles", {
        operator: me.email,
        query: { q, page },
      }),
      profileRequest<Report[]>("/admin/reports", { operator: me.email }),
      profileRequest<Emails>("/admin/emails", { operator: me.email }),
    ])
  } catch {
    return <p role="alert">Teacher profiles could not be loaded. Reload and try again.</p>
  }
  const stuckSince = emails.stuck ? emails.oldest : null
  const pages = Math.max(1, Math.ceil(profiles.total / profiles.page_size))
  const pageLink = (number: number) =>
    `/admin/teacher-profiles?${new URLSearchParams({ ...(q ? { q } : {}), page: String(number) })}`

  return (
    <section>
      <h1 className="text-3xl font-bold">Teacher profiles</h1>
      <p className="mt-2 text-slate-600">
        Free public pages at schoolbase.africa/profile. Hide a profile that’s fake or
        breaks the rules; the teacher still sees it, marked hidden.
      </p>

      {(stuckSince || emails.failed.length > 0) && (
        <div className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <h2 className="text-xl font-bold text-amber-950">Emails need attention</h2>
          {stuckSince && (
            <p className="mt-2 text-amber-950">
              {emails.waiting} email(s) waiting to be sent, the oldest since{" "}
              {formatTime(stuckSince)}. They are retried automatically for three days.
              {emails.last_error && <> Last error: {emails.last_error}</>}
            </p>
          )}
          {emails.failed.length > 0 && (
            <ul className="mt-3 space-y-3">
              {emails.failed.map((email) => (
                <li key={email.id} className="rounded-xl bg-white p-3 text-sm">
                  <p className="font-semibold">
                    {email.subject} → {email.to_email}
                  </p>
                  <p className="text-slate-600">
                    Failed {formatTime(email.failed_at)}: {email.failure_reason}
                  </p>
                  {canChange && !email.expired && <RetryEmailForm id={email.id} />}
                  {email.expired && (
                    <p className="text-xs text-slate-500">
                      No longer useful (an expired code or link), so it can’t be sent
                      again.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <h2 className="mt-8 text-xl font-bold">Open reports ({reports.length})</h2>
      {reports.length === 0 ? (
        <p className="mt-2 text-slate-600">No open reports.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {reports.map((report) => (
            <li
              key={report.id}
              className="rounded-2xl border border-slate-200 bg-white p-4"
            >
              <p className="text-sm text-slate-500">
                {formatTime(report.created_at)} ·{" "}
                {report.handle ? (
                  <a
                    href={`/profile/${report.handle}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-red-700 hover:underline"
                  >
                    {report.full_name}
                  </a>
                ) : (
                  report.full_name
                )}
                {report.hidden_at && " (hidden)"}
                {report.reporter_email && ` · from ${report.reporter_email}`}
              </p>
              <p className="mt-2 whitespace-pre-line">{report.reason}</p>
              {canChange && (
                <div className="mt-3 max-w-xl">
                  <ResolveForm id={report.id} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl font-bold">All profiles ({profiles.total})</h2>
        <form className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Name, email, address or school"
            aria-label="Search profiles"
            className="w-72 max-w-full rounded-full border border-slate-300 px-4 py-2 text-sm"
          />
          <button className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
            Search
          </button>
        </form>
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="p-3">Teacher</th>
              <th className="p-3">Current school</th>
              <th className="p-3">Followers</th>
              <th className="p-3">Joined</th>
              <th className="p-3">Status</th>
              {canChange && <th className="p-3">Change</th>}
            </tr>
          </thead>
          <tbody>
            {profiles.profiles.map((profile) => (
              <tr
                key={profile.id}
                className="border-b border-slate-100 align-top last:border-0"
              >
                <td className="p-3">
                  {profile.handle ? (
                    <a
                      href={`/profile/${profile.handle}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-red-700 hover:underline"
                    >
                      {profile.full_name}
                    </a>
                  ) : (
                    <span className="text-slate-500">Not set up yet</span>
                  )}
                  <div className="text-xs text-slate-500">{profile.email}</div>
                </td>
                <td className="p-3">{profile.current_school ?? "—"}</td>
                <td className="p-3">{profile.follower_count}</td>
                <td className="p-3 whitespace-nowrap">
                  {formatTime(profile.created_at)}
                </td>
                <td className="p-3">
                  {profile.hidden_at ? (
                    <span className="text-amber-800">
                      Hidden: {profile.hidden_reason}
                    </span>
                  ) : (
                    "Public"
                  )}
                  {profile.open_reports > 0 && (
                    <div className="text-xs text-red-700">
                      {profile.open_reports} open report(s)
                    </div>
                  )}
                </td>
                {canChange && (
                  <td className="min-w-64 p-3">
                    <HideForm id={profile.id} hidden={Boolean(profile.hidden_at)} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav aria-label="Profile pages" className="mt-4 flex gap-4 text-sm font-semibold">
          {profiles.page > 1 && (
            <Link href={pageLink(profiles.page - 1)} className="text-red-700">
              ← Previous
            </Link>
          )}
          <span className="text-slate-500">
            Page {profiles.page} of {pages}
          </span>
          {profiles.page < pages && (
            <Link href={pageLink(profiles.page + 1)} className="text-red-700">
              Next →
            </Link>
          )}
        </nav>
      )}
    </section>
  )
}

import Link from "next/link"
import type { Metadata } from "next"
import { formatTime, platformRequest } from "@/lib/platform-admin"
import { naira, profileRequest } from "@/lib/teacher-profile"
import {
  HideForm,
  PostsPerDayForm,
  ResolveForm,
  RetryEmailForm,
  ConfirmNoRefundForm,
  RefundGiftForm,
  ReleasePayoutForm,
  RevokeVerificationForm,
  TeacherPostLimitForm,
  VerificationDecisionForm,
} from "./forms"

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
  posts_per_day: number | null
  verification_status: "none" | "pending" | "verified" | "rejected"
}
type VerificationRequest = {
  id: string
  handle: string | null
  full_name: string | null
  email: string
  current_school: string | null
  past_schools: { school: string; start_year: number | null; end_year: number | null }[]
  submitted_at: string
  payout_account: {
    bank_name: string
    account_name: string
    account_last4: string
  } | null
  documents: {
    id: string
    kind: "identity" | "teaching"
    content_type: string
    size_bytes: number
    available: boolean
  }[]
}
type GiftsOverview = {
  gifts: {
    id: string
    amount_kobo: number
    supporter_name: string | null
    supporter_email: string
    status: "paid" | "refund_pending" | "refunded" | "refund_failed"
    paid_at: string | null
    refund_requested_by: string | null
    refund_reason: string | null
    refund_error: string | null
    refund_unknown_since: string | null
    teacher_id: string
    full_name: string | null
    handle: string | null
    verification_status: string
  }[]
  held_for_unverified: { count: number; total_kobo: number }
  bank_changes: {
    teacher_id: string
    full_name: string | null
    handle: string | null
    bank_name: string
    account_name: string
    account_last4: string
    updated_at: string
  }[]
  not_synced: {
    teacher_id: string
    full_name: string | null
    settlement_wanted: string
    settlement_error: string | null
  }[]
  unresolved_pending: number
}
type Settings = {
  posts_per_day: number
  updated_at: string
  updated_by: string | null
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
  post_id: string | null
  post_body: string | null
  post_created_at: string | null
  post_hidden_at: string | null
  post_deleted: boolean | null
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
  // Optional: the rest of the tab still works if these can't be read.
  const verifications = await profileRequest<VerificationRequest[]>(
    "/admin/verifications",
    {
      operator: me.email,
    }
  ).catch(() => [] as VerificationRequest[])
  const giftsOverview = await profileRequest<GiftsOverview>("/admin/gifts", {
    operator: me.email,
  }).catch(() => null)
  const settings = await profileRequest<Settings>("/admin/settings", {
    operator: me.email,
  }).catch(() => null)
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

      {settings && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-xl font-bold">Posting limit</h2>
          <p className="mt-1 text-slate-600">
            {settings.posts_per_day === 0
              ? "Posting is paused for every teacher."
              : `Each teacher can post up to ${settings.posts_per_day} time${settings.posts_per_day === 1 ? "" : "s"} a day.`}{" "}
            Every post is emailed to all of that teacher’s followers, so lower this to
            send fewer emails. A teacher’s own limit (in the table below) overrides it.
          </p>
          {settings.updated_by && (
            <p className="mt-1 text-xs text-slate-500">
              Last changed by {settings.updated_by}, {formatTime(settings.updated_at)}
            </p>
          )}
          {canChange && <PostsPerDayForm current={settings.posts_per_day} />}
        </div>
      )}

      <h2 className="mt-8 text-xl font-bold">
        Verification requests ({verifications.length})
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Check both documents match the teacher before approving; every teacher is checked
        before any payout. If their school uses SchoolBase, also search that school’s
        staff records. Opening a document is recorded.
      </p>
      {verifications.length === 0 ? (
        <p className="mt-2 text-slate-600">No requests waiting.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {verifications.map((request) => (
            <li
              key={request.id}
              className="rounded-2xl border border-slate-200 bg-white p-4"
            >
              <p className="font-semibold">
                {request.handle ? (
                  <a
                    href={`/profile/${request.handle}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-red-700 hover:underline"
                  >
                    {request.full_name}
                  </a>
                ) : (
                  request.full_name
                )}{" "}
                <span className="text-sm font-normal text-slate-500">
                  · {request.email} · sent {formatTime(request.submitted_at)}
                </span>
              </p>
              <p className="mt-1 text-sm text-slate-700">
                Teaches at {request.current_school ?? "—"}
                {request.past_schools.length > 0 &&
                  ` · before: ${request.past_schools.map((entry) => entry.school).join(", ")}`}
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {request.payout_account
                  ? `Bank account name: ${request.payout_account.account_name} (${request.payout_account.bank_name}, ending ${request.payout_account.account_last4}). It should match the documents.`
                  : "No bank account added yet."}
              </p>
              <ul className="mt-2 flex flex-wrap gap-3 text-sm">
                {request.documents.map((document) => (
                  <li key={document.id}>
                    {document.available && canChange ? (
                      <a
                        href={`/admin/teacher-profiles/documents/${request.id}/${document.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-red-700 hover:underline"
                      >
                        Open{" "}
                        {document.kind === "identity" ? "identity" : "proof of teaching"}{" "}
                        ({document.content_type === "application/pdf" ? "PDF" : "image"},{" "}
                        {Math.max(1, Math.round(document.size_bytes / 1024))} KB)
                      </a>
                    ) : (
                      <span className="text-slate-500">
                        {document.kind === "identity" ? "Identity" : "Proof of teaching"}{" "}
                        {document.available ? "(operators only)" : "(deleted)"}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {canChange && (
                <div className="mt-3 max-w-xl">
                  <VerificationDecisionForm teacherId={request.id} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {giftsOverview && (
        <>
          <h2 className="mt-8 text-xl font-bold">Gifts</h2>
          <p className="mt-1 text-sm text-slate-600">
            Paid by Paystack straight to each teacher’s bank account; payouts wait until
            the teacher is verified.{" "}
            {giftsOverview.held_for_unverified.count > 0 &&
              `${giftsOverview.held_for_unverified.count} gift(s), ${naira(giftsOverview.held_for_unverified.total_kobo)}, held for teachers not yet verified. Refund only those whose teacher will not be verified.`}
          </p>
          {giftsOverview.unresolved_pending > 0 && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              {giftsOverview.unresolved_pending} gift(s) started over an hour ago are
              still unconfirmed: Paystack either hasn’t answered or its answer didn’t
              match (see the backend logs for “does not match”). They are checked again
              every few minutes.
            </p>
          )}
          {giftsOverview.not_synced.length > 0 && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              Paystack hasn’t yet accepted a payout change for{" "}
              {giftsOverview.not_synced
                .map(
                  (row) =>
                    `${row.full_name} (${row.settlement_wanted === "manual" ? "hold" : "release"})`
                )
                .join(", ")}
              . It is retried every few minutes.{" "}
              {giftsOverview.not_synced[0].settlement_error &&
                `Last error: ${giftsOverview.not_synced[0].settlement_error}`}
            </p>
          )}
          {giftsOverview.bank_changes.length > 0 && (
            <ul className="mt-3 space-y-3">
              {giftsOverview.bank_changes.map((change) => (
                <li
                  key={change.teacher_id}
                  className="rounded-2xl border border-amber-300 bg-amber-50 p-4"
                >
                  <p className="text-sm text-amber-950">
                    <strong>{change.full_name}</strong> changed their bank account on{" "}
                    {formatTime(change.updated_at)}: {change.account_name} (
                    {change.bank_name}, ending {change.account_last4}). Payouts are held
                    until you check it matches the verified teacher.
                  </p>
                  {canChange && (
                    <div className="mt-2 max-w-xl">
                      <ReleasePayoutForm teacherId={change.teacher_id} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {giftsOverview.gifts.length === 0 ? (
            <p className="mt-2 text-slate-600">No gifts yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {giftsOverview.gifts.map((gift) => (
                <li
                  key={gift.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-sm"
                >
                  <p>
                    <strong>{naira(gift.amount_kobo)}</strong> to {gift.full_name}
                    {gift.verification_status !== "verified" &&
                      " (not verified)"} from {gift.supporter_name ?? "a supporter"} (
                    {gift.supporter_email}) · {formatTime(gift.paid_at)} ·{" "}
                    {gift.status === "paid"
                      ? "paid"
                      : gift.status === "refund_pending"
                        ? gift.refund_unknown_since
                          ? `refund requested by ${gift.refund_requested_by}; Paystack’s answer was unclear. It is checked against Paystack’s records; no second refund until it’s settled or you confirm none was made`
                          : `refund requested by ${gift.refund_requested_by}`
                        : gift.status === "refunded"
                          ? `refunded (${gift.refund_reason})`
                          : `refund failed: ${gift.refund_error}`}
                  </p>
                  {canChange &&
                    gift.status === "refund_pending" &&
                    gift.refund_unknown_since && (
                      <div className="mt-2 max-w-xl">
                        <ConfirmNoRefundForm id={gift.id} />
                      </div>
                    )}
                  {canChange &&
                    (gift.status === "paid" || gift.status === "refund_failed") && (
                      <div className="mt-2 max-w-xl">
                        <RefundGiftForm id={gift.id} amount={naira(gift.amount_kobo)} />
                      </div>
                    )}
                </li>
              ))}
            </ul>
          )}
        </>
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
              {report.post_id && (
                <blockquote className="mt-2 border-l-4 border-slate-200 pl-3 text-sm text-slate-700">
                  <p className="text-xs font-semibold text-slate-500">
                    About a post from {formatTime(report.post_created_at)}
                    {report.post_deleted
                      ? " (deleted by the teacher)"
                      : report.post_hidden_at
                        ? " (hidden)"
                        : ""}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{report.post_body}</p>
                </blockquote>
              )}
              <p className="mt-2 whitespace-pre-line">{report.reason}</p>
              {canChange && (
                <div className="mt-3 flex max-w-xl flex-col gap-2">
                  {report.post_id && !report.post_deleted && (
                    <HideForm
                      id={report.post_id}
                      hidden={Boolean(report.post_hidden_at)}
                      kind="post"
                    />
                  )}
                  <ResolveForm id={report.id} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl font-bold">All profiles ({profiles.total})</h2>
        <form method="get" className="flex gap-2">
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
                  {profile.verification_status === "verified" && (
                    <div className="text-xs font-semibold text-green-800">✓ Verified</div>
                  )}
                  {profile.verification_status === "pending" && (
                    <div className="text-xs text-blue-800">Verification requested</div>
                  )}
                  {profile.posts_per_day !== null && (
                    <div className="text-xs text-slate-600">
                      {profile.posts_per_day === 0
                        ? "Posting stopped"
                        : `Own limit: ${profile.posts_per_day} posts a day`}
                    </div>
                  )}
                  {profile.open_reports > 0 && (
                    <div className="text-xs text-red-700">
                      {profile.open_reports} open report(s)
                    </div>
                  )}
                </td>
                {canChange && (
                  <td className="min-w-64 space-y-2 p-3">
                    <HideForm id={profile.id} hidden={Boolean(profile.hidden_at)} />
                    {profile.verification_status === "verified" && (
                      <RevokeVerificationForm teacherId={profile.id} />
                    )}
                    {profile.handle && (
                      <TeacherPostLimitForm
                        id={profile.id}
                        current={profile.posts_per_day}
                      />
                    )}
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

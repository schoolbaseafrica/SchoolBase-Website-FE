import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import QRCode from "qrcode"
import {
  ProfileRequestError,
  profileRequest,
  profileUrl,
  yearsText,
  type Follower,
  type MyPost,
  type PostAllowance,
  type Payout,
  type ReceivedGift,
  type TeacherMe,
  type Verification,
  naira,
} from "@/lib/teacher-profile"
import { signOutTeacher } from "../actions"
import { CopyLink, PhotoEditor, ProfileEditor } from "./editor"
import { DeletePostButton, PostComposer } from "./posts"
import { ProfileDrawer } from "./drawer"
import { VerificationPanel } from "./verification"
import { PayoutPanel } from "./payout"
import { PostBody } from "../../post-body"

export const metadata: Metadata = {
  title: "Your teacher page · SchoolBase",
  robots: { index: false },
}
export const dynamic = "force-dynamic"

function when(value: string) {
  return new Date(value).toLocaleDateString("en-NG", {
    dateStyle: "medium",
    timeZone: "Africa/Lagos",
  })
}

export default async function TeacherDashboard() {
  let me: TeacherMe
  let followers: { followers: Follower[]; awaiting_confirmation: number }
  let posts: MyPost[]
  let allowance: PostAllowance | null
  let verification: Verification | null
  let payout: Payout | null
  let banks: { name: string; code: string }[] | null
  let gifts: { gifts: ReceivedGift[]; total_kobo: number } | null
  try {
    ;[me, followers, posts, allowance, verification, payout, banks, gifts] =
      await Promise.all([
        profileRequest<TeacherMe>("/me", { teacher: true }),
        profileRequest<{ followers: Follower[]; awaiting_confirmation: number }>(
          "/me/followers",
          { teacher: true }
        ),
        // Posts failing to load must not take the rest of the dashboard down.
        profileRequest<MyPost[]>("/me/posts", { teacher: true }).catch(
          () => [] as MyPost[]
        ),
        profileRequest<PostAllowance>("/me/posts/allowance", { teacher: true }).catch(
          () => null
        ),
        profileRequest<Verification>("/me/verification", { teacher: true }).catch(
          () => null
        ),
        profileRequest<Payout>("/me/payout", { teacher: true }).catch(() => null),
        // Unavailable (no Paystack key yet) shows "not available yet" instead of the form.
        profileRequest<{ name: string; code: string }[]>("/me/payout/banks", {
          teacher: true,
        }).catch(() => null),
        profileRequest<{ gifts: ReceivedGift[]; total_kobo: number }>("/me/gifts", {
          teacher: true,
        }).catch(() => null),
      ])
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 401) redirect("/teacher")
    throw error
  }
  const url = me.handle ? profileUrl(me.handle) : null
  const qr = url
    ? await QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: "M" })
    : null

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 pb-28 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold">
            {me.full_name ? `Hello, ${me.full_name.split(" ")[0]}` : "Your teacher page"}
          </h1>
          <p className="mt-1 text-sm break-all text-slate-500">Signed in as {me.email}</p>
        </div>
        <form action={signOutTeacher}>
          <button className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50">
            Sign out
          </button>
        </form>
      </div>

      {me.hidden_at && (
        <p role="alert" className="mt-6 rounded-2xl bg-amber-50 px-5 py-4 text-amber-900">
          Your profile is hidden from the public while our team reviews it. Contact
          SchoolBase if you think this is a mistake.
        </p>
      )}

      {!me.handle && (
        <p className="mt-8 rounded-2xl bg-red-50 px-5 py-4 text-red-900">
          Start by setting up your profile under <strong>Profile &amp; sharing</strong>{" "}
          (bottom left). Once it’s saved you can post and share your page.
        </p>
      )}

      {me.handle && !me.hidden_at && (
        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Posts</h2>
          {allowance?.per_day === 0 ? (
            <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
              Posting is paused for your page by SchoolBase.
            </p>
          ) : (
            <PostComposer
              followerCount={followers.followers.length}
              allowance={allowance}
            />
          )}
          {posts.length > 0 && (
            <ul className="mt-6 divide-y divide-slate-100 border-t border-slate-100">
              {posts.map((post) => (
                <li key={post.id} className="py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-slate-500">
                    <span>{when(post.created_at)}</span>
                    <DeletePostButton id={post.id} />
                  </div>
                  {post.hidden_at && (
                    <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      Hidden by SchoolBase: {post.hidden_reason}
                    </p>
                  )}
                  <div className="mt-2">
                    <PostBody body={post.body} html={post.body_html} />
                  </div>
                  {post.has_photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/teacher/posts/${post.id}/photo`}
                      alt="Photo in this post"
                      className="mt-3 max-h-64 rounded-xl object-cover"
                    />
                  )}
                  <p className="mt-2 text-sm text-slate-500">
                    {post.like_count === 1 ? "1 like" : `${post.like_count} likes`}
                    {post.emails_sent + post.emails_waiting > 0 &&
                      ` · Emailed to ${post.emails_sent}${post.emails_waiting ? `, ${post.emails_waiting} still sending` : ""}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {gifts && gifts.gifts.length > 0 && (
        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">
            Gifts{" "}
            <span className="text-slate-500">({naira(gifts.total_kobo)} received)</span>
          </h2>
          {payout?.payouts !== "active" && (
            <p className="mt-1 text-sm text-amber-800">
              Held safely until{" "}
              {payout?.held_because === "bank_changed"
                ? "our team checks your new bank account"
                : "you’re verified"}
              . Open Profile &amp; sharing to see what’s needed.
            </p>
          )}
          <ul className="mt-4 divide-y divide-slate-100">
            {gifts.gifts.map((gift) => (
              <li key={gift.id} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold">
                    {naira(gift.amount_kobo)}{" "}
                    <span className="font-normal text-slate-600">
                      from {gift.supporter_name ?? "a supporter"}
                    </span>
                  </span>
                  <span className="text-sm text-slate-500">
                    {when(gift.paid_at)}
                    {gift.status === "refunded" && " · refunded"}
                    {gift.status === "refund_pending" && " · being refunded"}
                  </span>
                </div>
                {gift.message && (
                  <p className="mt-1 whitespace-pre-line text-slate-700">
                    “{gift.message}”
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">
          Followers <span className="text-slate-500">({followers.followers.length})</span>
        </h2>
        {followers.awaiting_confirmation > 0 && (
          <p className="mt-1 text-sm text-slate-500">
            {followers.awaiting_confirmation} more haven’t confirmed their email yet.
          </p>
        )}
        {followers.followers.length === 0 ? (
          <p className="mt-3 text-slate-600">
            No followers yet. Share your link to get started.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Name</th>
                  <th className="py-2 pr-4 font-semibold">Email</th>
                  <th className="py-2 pr-4 font-semibold">At school</th>
                  <th className="py-2 font-semibold">Following since</th>
                </tr>
              </thead>
              <tbody>
                {followers.followers.map((follower) => (
                  <tr
                    key={follower.email}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="py-2 pr-4 font-medium">{follower.name}</td>
                    <td className="py-2 pr-4 break-all">{follower.email}</td>
                    <td className="py-2 pr-4">
                      {yearsText(follower.start_year, follower.end_year) || "—"}
                    </td>
                    <td className="py-2 whitespace-nowrap">
                      {when(follower.confirmed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ProfileDrawer
        name={me.full_name}
        photo={
          me.has_photo
            ? `/teacher/photo?v=${encodeURIComponent(me.photo_updated_at ?? "0")}`
            : null
        }
        openAtStart={!me.handle}
      >
        {url && qr ? (
          <section className="mt-6 grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-[1fr_auto]">
            <div className="min-w-0">
              <h2 className="text-xl font-bold">Share your profile</h2>
              <p className="mt-1 text-slate-600">
                Give students this link or QR code. They can follow you from your page.
              </p>
              <CopyLink url={url} />
              <Link
                href={`/profile/${me.handle}`}
                className="mt-3 inline-block font-semibold text-red-700 hover:underline"
              >
                View your public page →
              </Link>
            </div>
            <div className="flex flex-col items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`QR code for ${url}`} className="h-40 w-40" />
              <a
                href={qr}
                download={`${me.handle}-qr.png`}
                className="text-sm font-semibold text-red-700 hover:underline"
              >
                Download QR code
              </a>
            </div>
          </section>
        ) : (
          <p className="mt-6 rounded-2xl bg-red-50 px-5 py-4 text-red-900">
            Fill in your name and current school below and save. Your page address and QR
            code appear here once your profile is saved.
          </p>
        )}

        {me.handle && verification && <VerificationPanel verification={verification} />}
        {me.handle && (
          <PayoutPanel
            payout={payout}
            banks={banks}
            verified={verification?.status === "verified"}
          />
        )}

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Your details</h2>
          <PhotoEditor hasPhoto={me.has_photo} version={me.photo_updated_at} />
          <ProfileEditor me={me} />
        </section>
      </ProfileDrawer>
    </div>
  )
}

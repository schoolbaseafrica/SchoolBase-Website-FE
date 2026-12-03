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
  type TeacherMe,
} from "@/lib/teacher-profile"
import { signOutTeacher } from "../actions"
import { CopyLink, PhotoEditor, ProfileEditor } from "./editor"

export const metadata: Metadata = {
  title: "Your teacher profile · SchoolBase",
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
  try {
    ;[me, followers] = await Promise.all([
      profileRequest<TeacherMe>("/me", { teacher: true }),
      profileRequest<{ followers: Follower[]; awaiting_confirmation: number }>(
        "/me/followers",
        { teacher: true }
      ),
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Your teacher profile</h1>
          <p className="mt-1 text-sm text-slate-500">Signed in as {me.email}</p>
        </div>
        <form action={signOutTeacher}>
          <button className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">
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

      {url && qr ? (
        <section className="mt-8 grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-[1fr_auto]">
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
        <p className="mt-8 rounded-2xl bg-red-50 px-5 py-4 text-red-900">
          Fill in your name and current school below and save. Your page address and QR
          code appear once your profile is saved.
        </p>
      )}

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">Your details</h2>
        <PhotoEditor hasPhoto={me.has_photo} version={me.photo_updated_at} />
        <ProfileEditor me={me} />
      </section>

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
    </div>
  )
}

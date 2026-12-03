import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache } from "react"
import { cookies } from "next/headers"
import {
  ProfileRequestError,
  followedHandles,
  profileRequest,
  teacherCookie,
  yearsText,
  type PublicProfile,
} from "@/lib/teacher-profile"
import { FollowSection, ReportForm } from "../forms"

export const dynamic = "force-dynamic"

const load = cache(async (handle: string) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(handle) || handle.length > 60) return null
  try {
    return await profileRequest<PublicProfile>(`/profiles/${handle}`)
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 404) return null
    throw error
  }
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>
}): Promise<Metadata> {
  const profile = await load((await params).handle)
  if (!profile)
    return { title: "Teacher not found · SchoolBase", robots: { index: false } }
  const description = profile.current_school
    ? `${profile.full_name} teaches at ${profile.current_school}. Follow to stay in touch.`
    : `Follow ${profile.full_name} to stay in touch.`
  return {
    title: `${profile.full_name} · SchoolBase`,
    description,
    openGraph: { title: profile.full_name, description, type: "profile" },
  }
}

/**
 * The teacher looking at their own page; someone following, either a signed-in teacher whose
 * verified email follows or a browser that confirmed a follow; or anyone else.
 */
async function whoIsViewing(handle: string) {
  if ((await cookies()).has(teacherCookie)) {
    // A failed or expired session just means "not signed in"; the page still shows.
    const relation = await profileRequest<{ owner: boolean; following: boolean }>(
      `/me/relation/${handle}`,
      { teacher: true }
    ).catch(() => null)
    if (relation?.owner) return "owner" as const
    if (relation?.following) return "following" as const
  }
  return (await followedHandles()).includes(handle)
    ? ("following" as const)
    : ("visitor" as const)
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

export default async function TeacherProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>
}) {
  const { handle } = await params
  const profile = await load(handle)
  if (!profile) notFound()
  const viewer = await whoIsViewing(profile.handle)
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-left">
          {profile.has_photo ? (
            // Served by this site from the profile service; small, so no image optimisation.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/profile/${profile.handle}/photo?v=${profile.photo_version ?? "0"}`}
              alt={profile.full_name}
              className="h-28 w-28 shrink-0 rounded-full object-cover ring-4 ring-red-50"
            />
          ) : (
            <div
              aria-hidden
              className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-red-50 text-3xl font-bold text-red-700"
            >
              {initials(profile.full_name)}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-3xl font-bold break-words text-slate-950">
              {profile.full_name}
            </h1>
            {profile.current_school && (
              <p className="mt-1 text-lg text-slate-700">
                Teaches at {profile.current_school}
              </p>
            )}
            {profile.subjects.length > 0 && (
              <ul className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                {profile.subjects.map((subject) => (
                  <li
                    key={subject}
                    className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700"
                  >
                    {subject}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-sm text-slate-500">
              {profile.follower_count === 1
                ? "1 follower"
                : `${profile.follower_count} followers`}
            </p>
          </div>
        </div>

        {profile.bio && (
          <p className="mt-6 whitespace-pre-line text-slate-700">{profile.bio}</p>
        )}

        {profile.past_schools.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
              Has also taught at
            </h2>
            <ul className="mt-2 space-y-1 text-slate-700">
              {profile.past_schools.map((entry, index) => (
                <li key={`${entry.school}-${index}`}>
                  {entry.school}
                  {yearsText(entry.start_year, entry.end_year) && (
                    <span className="text-slate-500">
                      {" "}
                      · {yearsText(entry.start_year, entry.end_year)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold">Follow {profile.full_name}</h2>
        <p className="mt-1 text-slate-600">
          Get an email whenever {profile.full_name} shares something. Unsubscribe at any
          time.
        </p>
        <FollowSection handle={profile.handle} name={profile.full_name} viewer={viewer} />
      </section>

      {viewer !== "owner" && (
        <div className="mt-6 flex flex-col items-center gap-3 text-center text-sm text-slate-500">
          <ReportForm handle={profile.handle} />
          <p>
            Made with{" "}
            <Link href="/" className="font-semibold text-red-700 hover:underline">
              SchoolBase
            </Link>{" "}
            · Are you a teacher?{" "}
            <Link href="/teacher" className="font-semibold text-red-700 hover:underline">
              Create your free profile
            </Link>
          </p>
        </div>
      )}
    </div>
  )
}

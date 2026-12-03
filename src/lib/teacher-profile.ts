import "server-only"
import { cookies, headers } from "next/headers"

/** The teacher's session with the profile service: 90 days, renewed as they use the site. */
export const teacherCookie = "sb_teacher_session"
export const TEACHER_SESSION_SECONDS = 90 * 24 * 60 * 60

export type PastSchool = {
  school: string
  start_year: number | null
  end_year: number | null
}
export type TeacherMe = {
  id: string
  email: string
  full_name: string | null
  handle: string | null
  current_school: string | null
  subjects: string[]
  bio: string | null
  past_schools: PastSchool[]
  has_photo: boolean
  photo_updated_at: string | null
  hidden_at: string | null
  created_at: string
}
export type PublicProfile = {
  handle: string
  full_name: string
  current_school: string | null
  subjects: string[]
  bio: string | null
  past_schools: PastSchool[]
  has_photo: boolean
  photo_version: string | null
  /** Checked by SchoolBase staff (identity and proof of teaching). */
  verified: boolean
  /** The teacher has a payout account, so supporters can give. */
  accepts_gifts: boolean
  follower_count: number
}
export type PublicPost = {
  id: string
  body: string
  /** Cleaned by the profile service; null for posts written before formatting. */
  body_html: string | null
  created_at: string
  has_photo: boolean
  like_count: number
}
export type MyPost = PublicPost & {
  hidden_at: string | null
  hidden_reason: string | null
  emails_sent: number
  emails_waiting: number
}
export type PostAllowance = { per_day: number; used: number; remaining: number }
export type Verification = {
  status: "none" | "pending" | "verified" | "rejected"
  submitted_at: string | null
  decided_at: string | null
  /** Why it was rejected or reset; shown to the teacher. */
  note: string | null
  documents: {
    kind: "identity" | "teaching"
    content_type: string
    size_bytes: number
    created_at: string
  }[]
}
export type Payout = {
  account: {
    bank_name: string
    account_name: string
    account_last4: string
    needs_review: boolean
  } | null
  payouts?: "held" | "active"
  held_because?: "not_verified" | "bank_changed" | null
}
export type ReceivedGift = {
  id: string
  amount_kobo: number
  supporter_name: string | null
  message: string | null
  status: "paid" | "refund_pending" | "refunded" | "refund_failed"
  paid_at: string
}
export function naira(kobo: number) {
  return `₦${(kobo / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`
}
export type Follower = {
  name: string
  email: string
  start_year: number | null
  end_year: number | null
  confirmed_at: string
}

export class ProfileRequestError extends Error {
  constructor(
    public readonly status: number,
    /** The service's own explanation, safe to show (4xx only). */
    public readonly detail: string | null = null
  ) {
    super(detail ?? `Profile request failed with status ${status}`)
  }
}

function origin() {
  const raw = process.env.TEACHER_PROFILE_API_ORIGIN
  let url: URL
  try {
    url = new URL(raw || "")
  } catch {
    throw new Error("Teacher profile API is not configured")
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1"
  if (
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    url.pathname !== "/" ||
    url.search ||
    url.username
  )
    throw new Error("Teacher profile API is not configured")
  return url.origin
}

/** The visitor's address as the proxy in front of this site saw it, for the service's rate limits. */
async function visitorIp() {
  const list = await headers()
  const real = list.get("x-real-ip")?.trim()
  if (real) return real
  const forwarded = list.get("x-forwarded-for")?.split(",").at(-1)?.trim()
  return forwarded || ""
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "DELETE"
  json?: unknown
  raw?: { body: ArrayBuffer; type: string }
  /** Send the signed-in teacher's session. */
  teacher?: boolean
  /** Console calls: the acting operator's email. */
  operator?: string
  query?: Record<string, string | undefined>
}

export async function profileFetch(path: string, options: Options = {}) {
  if (!/^\/[a-zA-Z0-9/_-]+$/.test(path) || path.includes("//"))
    throw new Error("Invalid profile path")
  const siteKey = process.env.TEACHER_PROFILE_SITE_KEY
  if (!siteKey) throw new Error("Teacher profile API is not configured")
  const requestHeaders: Record<string, string> = {
    "x-site-key": siteKey,
    "x-visitor-ip": await visitorIp(),
  }
  if (options.teacher) {
    const token = (await cookies()).get(teacherCookie)?.value
    if (!token) throw new ProfileRequestError(401)
    requestHeaders.authorization = `Bearer ${token}`
  }
  if (options.operator) {
    const adminToken = process.env.TEACHER_PROFILE_ADMIN_TOKEN
    if (!adminToken) throw new Error("Teacher profile admin is not configured")
    requestHeaders.authorization = `Bearer ${adminToken}`
    requestHeaders["x-operator-email"] = options.operator
  }
  let body: BodyInit | undefined
  if (options.json !== undefined) {
    requestHeaders["content-type"] = "application/json"
    body = JSON.stringify(options.json)
  } else if (options.raw) {
    requestHeaders["content-type"] = options.raw.type
    body = options.raw.body
  }
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(options.query ?? {}))
    if (value) params.set(key, value)
  const search = params.size ? `?${params}` : ""
  return fetch(`${origin()}${path}${search}`, {
    method: options.method ?? "GET",
    headers: requestHeaders,
    body,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  })
}

export async function profileRequest<T>(path: string, options: Options = {}): Promise<T> {
  const response = await profileFetch(path, options)
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      message?: unknown
    } | null
    const message = Array.isArray(payload?.message)
      ? payload.message[0]
      : payload?.message
    throw new ProfileRequestError(
      response.status,
      response.status < 500 && typeof message === "string" ? message.slice(0, 300) : null
    )
  }
  return response.json() as Promise<T>
}

export function profileUrl(handle: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://schoolbase.africa"
  return `${site.replace(/\/$/, "")}/profile/${handle}`
}

export function yearsText(start: number | null, end: number | null) {
  if (start && end) return start === end ? `${start}` : `${start}–${end}`
  if (start) return `from ${start}`
  if (end) return `until ${end}`
  return ""
}

/**
 * Profiles this browser has confirmed following. Only for display (show "You're following"
 * instead of the form); the service's follower list is the record. Handles only, nothing personal.
 */
export const followingCookie = "sb_following"
const FOLLOWING_MAX = 50
const HANDLE = /^[a-z0-9]+(-[a-z0-9]+)*$/

export async function followedHandles() {
  const raw = (await cookies()).get(followingCookie)?.value || ""
  return raw.split(".").filter((handle) => HANDLE.test(handle) && handle.length <= 60)
}

/** Only from a server action or route handler, where cookies can be written. */
export async function rememberFollowing(handle: string, following: boolean) {
  if (!HANDLE.test(handle)) return
  const rest = (await followedHandles()).filter((entry) => entry !== handle)
  const next = following ? [handle, ...rest].slice(0, FOLLOWING_MAX) : rest
  const store = await cookies()
  if (!next.length) {
    store.delete(followingCookie)
    return
  }
  store.set(followingCookie, next.join("."), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 400 * 24 * 60 * 60,
  })
}

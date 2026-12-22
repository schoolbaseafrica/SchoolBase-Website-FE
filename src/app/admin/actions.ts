"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import {
  PlatformRequestError,
  platformCookie,
  platformRequest,
  type School,
} from "@/lib/platform-admin"

export async function signIn(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const email = String(form.get("email") || "").trim()
  const password = String(form.get("password") || "")
  const raw = process.env.PLATFORM_API_ORIGIN
  if (!raw) return "Platform API is not configured"
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return "Platform API is not configured"
  }
  if (
    url.protocol !== "https:" ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  )
    return "Platform API is not configured"
  let response: Response
  try {
    response = await fetch(`${url.origin}/operators/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    return "Platform API is unavailable"
  }
  if (!response.ok)
    return response.status === 401
      ? "Invalid email or password"
      : "Platform API is unavailable"
  const result = (await response.json()) as {
    token?: string
    expires_in_seconds?: number
  }
  if (!result.token || !/^[A-Za-z0-9_-]{40,}$/.test(result.token))
    return "Invalid platform response"
  ;(await cookies()).set(platformCookie, result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: Math.min(result.expires_in_seconds || 28800, 28800),
  })
  redirect("/admin")
}

export async function signOut() {
  try {
    await platformRequest("/operators/logout", { method: "POST" })
  } catch {
    /* Clear local session regardless. */
  }
  ;(await cookies()).delete({ name: platformCookie, path: "/admin" })
  redirect("/admin/login")
}

export async function acknowledgeAlert(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!/^[0-9a-f-]{36}$/i.test(id) || !reason || reason.length > 1000)
    return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(`/alerts/${id}/acknowledge`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason }),
    })
  } catch {
    return "The alert could not be acknowledged. Reload and try again."
  }
  revalidatePath("/admin", "layout")
  return null
}

/** Mark one alert's notifications read (opening, escalation, resolution). */
export async function markAlertNotificationRead(form: FormData) {
  const id = String(form.get("id") || "")
  if (!/^[0-9a-f-]{36}$/i.test(id)) return
  try {
    await platformRequest(`/alerts/${id}/read`, { method: "POST" })
    revalidatePath("/admin", "layout")
  } catch {
    /* The notification remains unread if the request fails. */
  }
}

export async function markAllAlertNotificationsRead() {
  try {
    await platformRequest("/alerts/notifications/read-all", { method: "POST" })
    revalidatePath("/admin", "layout")
  } catch {
    /* Nothing changes if the request fails. */
  }
}

/** Retire a capacity source (for example a test one); platform admins only. */
export async function revokeMetricSource(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!/^[0-9a-f-]{36}$/i.test(id) || !reason || reason.length > 1000)
    return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(`/metric-collectors/${id}/revoke`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason }),
    })
  } catch {
    return "The source could not be revoked. Only a platform admin can revoke one."
  }
  revalidatePath("/admin", "layout")
  return null
}

export async function setAlertEmailPreference(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const preference = String(form.get("preference") || "")
  if (!["none", "critical", "all"].includes(preference))
    return "Choose a valid email preference."
  try {
    await platformRequest("/alerts/email-preference", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ preference }),
    })
    revalidatePath("/admin", "layout")
    return "Email preference saved."
  } catch {
    return "Email preference could not be saved. Reload and try again."
  }
}

export async function createPlatformOperator(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase()
  const display_name = String(form.get("display_name") || "").trim()
  const password = String(form.get("password") || "")
  const role = String(form.get("role") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
    return "Enter a valid email address."
  if (!display_name || display_name.length > 200) return "Enter a display name."
  if (password.length < 12) return "Use a password of at least 12 characters."
  if (!["viewer", "operator", "platform_admin"].includes(role))
    return "Choose a valid role."
  if (!reason || reason.length > 1000) return "Enter a reason for adding this user."
  try {
    await platformRequest("/operators", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, display_name, password, role, reason }),
    })
    revalidatePath("/admin/operators")
    return "User added. They can now sign in with the password you set."
  } catch (error) {
    if (error instanceof PlatformRequestError && error.status === 409)
      return "An operator with this email already exists."
    if (error instanceof PlatformRequestError && error.status === 403)
      return "Only a Platform admin can add users."
    return "The user could not be added. Check the details and try again."
  }
}

export async function createSchool(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const slug = String(form.get("slug") || "")
    .trim()
    .toLowerCase()
  const display_name = String(form.get("display_name") || "").trim()
  const frontend_url = String(form.get("frontend_url") || "").trim()
  const api_url = String(form.get("api_url") || "").trim()
  const lifecycle_state = String(form.get("lifecycle_state") || "onboarding")
  const reason = String(form.get("reason") || "").trim()

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80)
    return "Use a lowercase slug with letters, numbers, and single hyphens."
  if (!display_name || display_name.length > 200 || !reason || reason.length > 1000)
    return "Enter a school name and a reason for registration."
  if (!["onboarding", "active"].includes(lifecycle_state))
    return "Choose a valid school status."
  for (const value of [frontend_url, api_url]) {
    try {
      const url = new URL(value)
      if (
        url.protocol !== "https:" ||
        url.pathname !== "/" ||
        url.search ||
        url.hash ||
        url.username ||
        url.password ||
        url.port
      )
        return "Enter HTTPS origins without paths or ports."
    } catch {
      return "Enter valid HTTPS origins for the website and API."
    }
  }
  if (frontend_url === api_url) return "The website and API URLs must be different."

  let school: School
  try {
    school = await platformRequest<School>("/schools", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        slug,
        display_name,
        frontend_url,
        api_url,
        lifecycle_state,
        reason,
      }),
    })
  } catch (error) {
    if (error instanceof PlatformRequestError && error.status === 409)
      return "That school slug or domain is already registered."
    if (error instanceof PlatformRequestError && error.status === 400)
      return "Check the school details and try again."
    if (error instanceof PlatformRequestError && error.status === 403)
      return "Your operator role cannot register schools."
    if (error instanceof Error && error.message === "Unauthorized")
      return "Your session expired. Sign in again."
    return "School registration could not be completed. Try again."
  }
  revalidatePath("/admin", "layout")
  redirect(`/admin/schools/${school.slug}`)
}

/** Switch one optional feature on or off for one school, with a reason. */
export async function setSchoolEntitlement(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const slug = String(form.get("slug") || "")
  const offering = String(form.get("offering") || "")
  const enabled = form.get("enabled") === "true"
  const reason = String(form.get("reason") || "").trim()
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || !/^[a-z_]{2,40}$/.test(offering))
    return "Reload the page and try again."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(`/schools/${slug}/entitlements/${offering}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled, reason }),
    })
  } catch {
    return "The change could not be saved. Reload and try again."
  }
  revalidatePath(`/admin/schools/${slug}`)
  return null
}

const SLUG = /^[a-z0-9-]{1,80}$/
const FEATURE = /^[a-z_]{2,40}$/

/** Automatic (the platform schedule) or Manual enforcement for a school. */
export async function setEnforcementMode(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const slug = String(form.get("slug") || "")
  const mode = String(form.get("mode") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!SLUG.test(slug) || (mode !== "automatic" && mode !== "manual"))
    return "Reload the page and try again."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(`/schools/${slug}/billing/enforcement`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, reason }),
    })
  } catch (error) {
    return error instanceof PlatformRequestError && error.detail
      ? error.detail
      : "The change could not be saved."
  }
  revalidatePath(`/admin/schools/${slug}`)
  return null
}

/** Pause a feature, keep it on, or lift the choice, for an overdue school. */
export async function setEnforcementChoice(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const slug = String(form.get("slug") || "")
  const offering = String(form.get("offering") || "")
  const choice = String(form.get("choice") || "")
  const reason = String(form.get("reason") || "").trim()
  if (
    !SLUG.test(slug) ||
    !FEATURE.test(offering) ||
    !["pause", "keep_on", "lift"].includes(choice)
  )
    return "Reload the page and try again."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(
      choice === "lift"
        ? `/schools/${slug}/billing/enforcement/${offering}/lift`
        : `/schools/${slug}/billing/enforcement/${offering}`,
      {
        method: choice === "lift" ? "POST" : "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(choice === "lift" ? { reason } : { kind: choice, reason }),
      }
    )
  } catch (error) {
    return error instanceof PlatformRequestError && error.detail
      ? error.detail
      : "The change could not be saved."
  }
  revalidatePath(`/admin/schools/${slug}`)
  return null
}

/** Replace the platform schedule (steps sent as JSON from the editor). */
export async function saveBillingSchedule(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const reason = String(form.get("reason") || "").trim()
  let steps: unknown
  try {
    steps = JSON.parse(String(form.get("steps") || "[]"))
  } catch {
    return "Reload the page and try again."
  }
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(`/billing/schedule`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ steps, reason }),
    })
  } catch (error) {
    return error instanceof PlatformRequestError && error.detail
      ? error.detail
      : "The schedule could not be saved."
  }
  revalidatePath(`/admin/billing`)
  return "saved"
}

/** Naira typed by an operator (e.g. "150,000" or "150000.50") to whole kobo. */
function koboFrom(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "").replace(/[,\s₦]/g, "")
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null
  const kobo = Math.round(Number(text) * 100)
  return Number.isSafeInteger(kobo) ? kobo : null
}

async function billingCall(
  path: string,
  body: unknown,
  slug: string
): Promise<string | null> {
  try {
    await platformRequest(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  } catch (error) {
    return error instanceof PlatformRequestError && error.status === 400
      ? "The platform refused this. Check the values and try again."
      : error instanceof PlatformRequestError && error.status === 403
        ? "Only a platform admin can change billing."
        : "The change could not be saved. Reload and try again."
  }
  revalidatePath(`/admin/schools/${slug}`)
  revalidatePath("/admin/billing", "layout")
  return null
}

const slugOf = (form: FormData) => {
  const slug = String(form.get("slug") || "")
  return /^[a-z0-9-]{1,80}$/.test(slug) ? slug : null
}

export async function setBillingContract(_state: string | null, form: FormData) {
  const slug = slugOf(form)
  const amount = koboFrom(form.get("amount"))
  const cadence = String(form.get("cadence") || "")
  const startsOn = String(form.get("starts_on") || "")
  const reason = String(form.get("reason") || "").trim()
  if (
    !slug ||
    amount === null ||
    !["term", "year"].includes(cadence) ||
    !startsOn ||
    !reason
  )
    return "Fill in the price, period, start date and reason."
  return billingCall(
    `/schools/${slug}/billing/contract`,
    { cadence, amount_kobo: amount, starts_on: startsOn, reason },
    slug
  )
}

export async function addBillingPeriod(_state: string | null, form: FormData) {
  const slug = slugOf(form)
  const label = String(form.get("label") || "").trim()
  const startsOn = String(form.get("starts_on") || "")
  const endsOn = String(form.get("ends_on") || "")
  if (!slug || !label || !startsOn || !endsOn) return "Fill in the name and both dates."
  return billingCall(
    `/schools/${slug}/billing/periods`,
    { label, starts_on: startsOn, ends_on: endsOn, free: form.get("free") === "on" },
    slug
  )
}

/**
 * A one-off invoice for a service outside the subscription (SEO,
 * deployment, training). Prices include VAT unless it is switched off.
 */
export async function issueServiceInvoice(_state: string | null, form: FormData) {
  const slug = slugOf(form)
  const title = String(form.get("title") || "").trim()
  const dueOn = String(form.get("due_on") || "")
  const descriptions = form.getAll("description").map((value) => String(value).trim())
  const amounts = form.getAll("amount").map(koboFrom)
  const lines = descriptions
    .map((description, index) => ({ description, amount_kobo: amounts[index] }))
    .filter((line) => line.description || line.amount_kobo)
  if (!slug || !title || !/^\d{4}-\d{2}-\d{2}$/.test(dueOn))
    return "Fill in the title and the due date."
  if (!lines.length) return "Add at least one item with its amount."
  if (lines.some((line) => !line.description || !line.amount_kobo))
    return "Every item needs a description and an amount above zero."
  return billingCall(
    `/schools/${slug}/billing/invoices`,
    {
      title,
      due_on: dueOn,
      vat_rate_bp: form.get("vat") === "on" ? 750 : 0,
      lines,
    },
    slug
  )
}

export async function issueDueInvoices(_state: string | null, form: FormData) {
  const slug = slugOf(form)
  if (!slug) return "Reload the page and try again."
  return billingCall(`/schools/${slug}/billing/issue`, {}, slug)
}

export async function adjustInvoice(_state: string | null, form: FormData) {
  const slug = slugOf(form)
  const id = String(form.get("id") || "")
  const kind = String(form.get("kind") || "")
  const amount = koboFrom(form.get("amount"))
  const reason = String(form.get("reason") || "").trim()
  if (
    !slug ||
    !/^[0-9a-f-]{36}$/i.test(id) ||
    !["credit", "charge"].includes(kind) ||
    !amount ||
    !reason
  )
    return "Fill in the amount and reason."
  return billingCall(
    `/invoices/${id}/adjustments`,
    { kind, amount_kobo: amount, reason },
    slug
  )
}

/** A payment received outside Paystack: bank transfer, cash or cheque. */
export async function recordInvoicePayment(_state: string | null, form: FormData) {
  const slug = slugOf(form)
  const id = String(form.get("id") || "")
  const amount = koboFrom(form.get("amount"))
  const paidOn = String(form.get("paid_on") || "")
  const channel = String(form.get("channel") || "")
  const reference = String(form.get("reference") || "").trim()
  const note = String(form.get("note") || "").trim()
  if (
    !slug ||
    !/^[0-9a-f-]{36}$/i.test(id) ||
    !amount ||
    !/^\d{4}-\d{2}-\d{2}$/.test(paidOn) ||
    !["bank_transfer", "cash", "cheque", "other"].includes(channel)
  )
    return "Fill in the amount, the date it was received and how it was paid."
  if (reference && !/^[\w./ -]{1,100}$/.test(reference))
    return "The reference can use letters, numbers, spaces and . / - only."
  try {
    await platformRequest(`/invoices/${id}/payments`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        amount_kobo: amount,
        paid_on: paidOn,
        channel,
        ...(reference ? { reference } : {}),
        ...(note ? { note } : {}),
      }),
    })
  } catch (error) {
    if (error instanceof PlatformRequestError && error.status === 409)
      return "A payment with that reference is already recorded on this invoice's books."
    if (error instanceof PlatformRequestError && error.status === 400)
      return "The platform refused this. The date cannot be in the future, and a void invoice takes no payment."
    if (error instanceof PlatformRequestError && error.status === 403)
      return "Only a platform admin can record payments."
    return "The payment could not be recorded. Reload and check before trying again."
  }
  revalidatePath(`/admin/schools/${slug}`)
  revalidatePath("/admin/billing", "layout")
  return null
}

export async function voidInvoice(_state: string | null, form: FormData) {
  const slug = slugOf(form)
  const id = String(form.get("id") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!slug || !/^[0-9a-f-]{36}$/i.test(id) || !reason) return "Give a reason."
  return billingCall(`/invoices/${id}/void`, { reason }, slug)
}

export type SchoolTokenState = { error: string | null; token: string | null }

/**
 * Issue a token the school uses to report to the platform and read its
 * features. The platform keeps only its hash, so it is returned once.
 */
export async function createSchoolToken(
  _state: SchoolTokenState,
  form: FormData
): Promise<SchoolTokenState> {
  const slug = String(form.get("slug") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!SLUG.test(slug)) return { error: "Reload the page and try again.", token: null }
  if (!reason || reason.length > 1000)
    return { error: "Enter a reason of up to 1,000 characters.", token: null }
  let token: string
  try {
    const created = await platformRequest<{ token: string }>(
      `/schools/${slug}/credentials`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reason }),
      }
    )
    token = created.token
  } catch (error) {
    return {
      error:
        error instanceof PlatformRequestError && error.detail
          ? error.detail
          : "The token could not be created.",
      token: null,
    }
  }
  revalidatePath(`/admin/schools/${slug}`)
  return { error: null, token }
}

/** Stop a school token working, e.g. after replacing it. */
export async function revokeSchoolToken(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const slug = String(form.get("slug") || "")
  const id = String(form.get("id") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!SLUG.test(slug) || !/^[0-9a-f-]{36}$/i.test(id))
    return "Reload the page and try again."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(`/schools/${slug}/credentials/${id}/revoke`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason }),
    })
  } catch (error) {
    return error instanceof PlatformRequestError && error.detail
      ? error.detail
      : "The token could not be revoked."
  }
  revalidatePath(`/admin/schools/${slug}`)
  return null
}

const LIFECYCLE = ["onboarding", "active", "suspended", "retired"]

function httpsOrigin(value: string): string | null {
  try {
    const url = new URL(value)
    if (
      url.protocol !== "https:" ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      url.username ||
      url.password ||
      url.port
    )
      return null
    return url.origin.toLowerCase()
  } catch {
    return null
  }
}

/** Change a school's name, addresses, support email or state. Sends only what changed. */
export async function updateSchoolDetails(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const slug = String(form.get("slug") || "")
  const version = Number(form.get("version"))
  const reason = String(form.get("reason") || "").trim()
  if (!SLUG.test(slug) || !Number.isSafeInteger(version) || version < 1)
    return "Reload the page and try again."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."

  const read = (name: string) => String(form.get(name) ?? "").trim()
  const was = (name: string) => String(form.get(`was_${name}`) ?? "").trim()
  const changes: Record<string, string | null> = {}

  const displayName = read("display_name")
  if (!displayName || displayName.length > 200) return "Enter the school's name."
  if (displayName !== was("display_name")) changes.display_name = displayName

  for (const [name, label] of [
    ["frontend_url", "website"],
    ["api_url", "API"],
  ] as const) {
    const origin = httpsOrigin(read(name))
    if (!origin)
      return `Enter the ${label} address as https://host, without a path or port.`
    if (origin !== was(name)) changes[name] = origin
  }
  if (
    (changes.frontend_url ?? was("frontend_url")) === (changes.api_url ?? was("api_url"))
  )
    return "The website and API addresses must be different."

  const email = read("support_email").toLowerCase()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Enter a valid support email, or leave it blank."
  if (email !== was("support_email")) changes.support_email = email || null

  const coolify = read("coolify_resource_ref")
  if (coolify && !/^[a-z0-9]{20,40}$/.test(coolify))
    return "The Coolify app ID is the 24-character code in the app's Coolify address, letters and numbers only."
  if (coolify !== was("coolify_resource_ref"))
    changes.coolify_resource_ref = coolify || null

  const lifecycle = read("lifecycle_state")
  if (!LIFECYCLE.includes(lifecycle)) return "Choose a valid state."
  if (lifecycle !== was("lifecycle_state")) changes.lifecycle_state = lifecycle

  if (!Object.keys(changes).length) return "Nothing has changed."
  try {
    await platformRequest(`/schools/${slug}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...changes, reason, expected_version: version }),
    })
  } catch (error) {
    if (error instanceof PlatformRequestError && error.status === 409)
      return error.detail === "School changed; reload before editing"
        ? "Someone else changed this school. Reload the page and try again."
        : "Another school already uses that address or Coolify app ID."
    return error instanceof PlatformRequestError && error.detail
      ? error.detail
      : "The change could not be saved."
  }
  revalidatePath("/admin", "layout")
  return null
}

export type FleetTokenState = { error: string | null; token: string | null }

/**
 * Issue the collector token that reports storage and container readings for
 * every school. The platform keeps only its hash, so it is returned once.
 */
export async function createFleetToken(
  _state: FleetTokenState,
  form: FormData
): Promise<FleetTokenState> {
  const reason = String(form.get("reason") || "").trim()
  if (!reason || reason.length > 1000)
    return { error: "Enter a reason of up to 1,000 characters.", token: null }
  let token: string
  try {
    token = (
      await platformRequest<{ token: string }>("/fleet-collectors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reason }),
      })
    ).token
  } catch (error) {
    return {
      error:
        error instanceof PlatformRequestError && error.detail
          ? error.detail
          : "The token could not be created.",
      token: null,
    }
  }
  revalidatePath("/admin/infrastructure")
  return { error: null, token }
}

/** Stop a collector token working. Readings stop until the collector has a new one. */
export async function revokeFleetToken(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!/^[0-9a-f-]{36}$/i.test(id)) return "Reload the page and try again."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(`/fleet-collectors/${id}/revoke`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason }),
    })
  } catch (error) {
    return error instanceof PlatformRequestError && error.detail
      ? error.detail
      : "The token could not be revoked."
  }
  revalidatePath("/admin/infrastructure")
  return null
}

/** Record that an overpayment was refunded to the school in Paystack. */
export async function markOverpaymentRefunded(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const reason = String(form.get("reason") || "").trim()
  const amount = Number(form.get("amount_kobo"))
  if (!/^[0-9a-f-]{36}$/i.test(id) || !Number.isSafeInteger(amount) || amount < 1)
    return "Reload the page and try again."
  if (!reason || reason.length > 1000) return "Enter a note of up to 1,000 characters."
  try {
    // The amount shown; the platform refuses if it changed since the page loaded.
    await platformRequest(`/billing/overpayments/${id}/refunded`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason, amount_kobo: amount }),
    })
  } catch (error) {
    return error instanceof PlatformRequestError && error.detail
      ? error.detail
      : "The refund could not be recorded."
  }
  revalidatePath("/admin/billing", "layout")
  return null
}

/** Choose the AI assistant's model for every school (platform admins). */
export async function setAgentModel(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const model = String(form.get("model") || "")
  const effort = String(form.get("effort") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!/^[a-z0-9.-]{1,80}$/.test(model) || !/^[a-z]{1,20}$/.test(effort))
    return "Choose a model and an effort."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest("/agent-model", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, effort, reason }),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    return message.includes("already")
      ? "That is already the assistant\u2019s model."
      : "The change could not be saved. Reload and try again."
  }
  revalidatePath("/admin/assistant")
  return "Saved. Schools with the assistant use it within about two minutes."
}

/** Set what one assistant top-up costs a school, and what it buys (platform admins). */
export async function setAgentTopupPrice(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const naira = Number(String(form.get("price_naira") || "").replace(/,/g, ""))
  const vatPercent = Number(form.get("vat_percent"))
  const budget = Number(form.get("budget_usd"))
  const reason = String(form.get("reason") || "").trim()
  const priceKobo = Math.round(naira * 100)
  const vatBp = Math.round(vatPercent * 100)
  if (!Number.isFinite(naira) || priceKobo < 10_000 || priceKobo > 100_000_000)
    return "Enter a price from ₦100 to ₦1,000,000."
  if (!Number.isFinite(vatPercent) || vatBp < 0 || vatBp > 10_000)
    return "Enter a VAT rate from 0 to 100%."
  if (!Number.isFinite(budget) || budget <= 0 || budget > 1000)
    return "Enter a model budget above $0 and up to $1,000."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest("/agent-allowance/price", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        price_kobo: priceKobo,
        vat_rate_bp: vatBp,
        budget_usd: budget,
        reason,
      }),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    return message.includes("already")
      ? "That is already the top-up price."
      : error instanceof PlatformRequestError && error.detail
        ? error.detail
        : "The price could not be saved. Reload and try again."
  }
  revalidatePath("/admin/assistant")
  return "Saved. Top-ups asked for from now on use this price."
}

/** Give a school an assistant allowance without charge (platform admins). */
export async function grantAgentAllowance(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const slug = String(form.get("school") || "")
  const budget = Number(form.get("budget_usd"))
  const startsOn = String(form.get("starts_on") || "")
  const endsBefore = String(form.get("ends_before") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return "Choose a school."
  if (!Number.isFinite(budget) || budget <= 0 || budget > 1000)
    return "Enter a model budget above $0 and up to $1,000."
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn) || !/^\d{4}-\d{2}-\d{2}$/.test(endsBefore))
    return "Enter the first and last day."
  if (!reason || reason.length > 1000) return "Enter a reason of up to 1,000 characters."
  try {
    await platformRequest(`/agent-allowance/schools/${encodeURIComponent(slug)}/grants`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // The form asks for the last day; the platform counts up to the day after.
      body: JSON.stringify({
        budget_usd: budget,
        starts_on: startsOn,
        ends_before: new Date(Date.parse(`${endsBefore}T00:00:00Z`) + 86_400_000)
          .toISOString()
          .slice(0, 10),
        reason,
      }),
    })
  } catch (error) {
    return error instanceof PlatformRequestError && error.detail
      ? error.detail
      : "The allowance could not be given. Reload and try again."
  }
  revalidatePath("/admin/assistant")
  return "Given. The school can use the assistant now."
}

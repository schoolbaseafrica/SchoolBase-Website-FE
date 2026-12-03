"use server"

import { revalidatePath } from "next/cache"
import { platformRequest } from "@/lib/platform-admin"
import { ProfileRequestError, profileRequest } from "@/lib/teacher-profile"

/** The console's operator, as the Platform service knows them; viewers may only look. */
async function actingOperator() {
  const me = await platformRequest<{ email: string; role: string }>("/operators/me")
  if (me.role !== "operator" && me.role !== "platform_admin")
    throw new Error("Viewers can’t change profiles")
  return me.email
}

function problem(error: unknown, fallback: string) {
  if (error instanceof ProfileRequestError && error.detail) return error.detail
  if (error instanceof Error && error.message.startsWith("Viewers")) return error.message
  return fallback
}

const ID = /^[0-9a-f-]{36}$/i

export async function setProfileHidden(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const hide = form.get("hide") === "true"
  const kind = form.get("kind") === "post" ? "posts" : "profiles"
  const reason = String(form.get("reason") || "").trim()
  if (!ID.test(id) || reason.length < 5 || reason.length > 500)
    return "Enter a reason of 5–500 characters."
  try {
    await profileRequest(`/admin/${kind}/${id}/${hide ? "hide" : "unhide"}`, {
      method: "POST",
      operator: await actingOperator(),
      json: { reason },
    })
  } catch (error) {
    return problem(error, "That couldn’t be changed. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

export async function resolveReport(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const resolution = String(form.get("resolution") || "").trim()
  if (!ID.test(id) || resolution.length < 5 || resolution.length > 500)
    return "Say what was done (5–500 characters)."
  try {
    await profileRequest(`/admin/reports/${id}/resolve`, {
      method: "POST",
      operator: await actingOperator(),
      json: { resolution },
    })
  } catch (error) {
    return problem(error, "The report couldn’t be closed. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

export async function retryEmail(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  if (!ID.test(id)) return "Reload and try again."
  try {
    await profileRequest(`/admin/emails/${id}/retry`, {
      method: "POST",
      operator: await actingOperator(),
    })
  } catch (error) {
    return problem(error, "The email couldn’t be queued again. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

/** "" means "use the setting for everyone" (teacher limits only). */
function limitValue(raw: FormDataEntryValue | null, allowDefault: boolean) {
  const text = String(raw ?? "").trim()
  if (allowDefault && text === "") return { value: null }
  if (!/^\d{1,2}$/.test(text) || Number(text) > 20) return null
  return { value: Number(text) }
}

export async function setPostsPerDay(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const limit = limitValue(form.get("posts_per_day"), false)
  const reason = String(form.get("reason") || "").trim()
  if (!limit) return "Enter a number from 0 to 20."
  if (reason.length < 5 || reason.length > 500)
    return "Enter a reason of 5–500 characters."
  try {
    await profileRequest("/admin/settings/posts-per-day", {
      method: "POST",
      operator: await actingOperator(),
      json: { posts_per_day: limit.value, reason },
    })
  } catch (error) {
    return problem(error, "The limit couldn’t be changed. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

export async function setTeacherPostLimit(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const limit = limitValue(form.get("posts_per_day"), true)
  const reason = String(form.get("reason") || "").trim()
  if (!ID.test(id) || !limit) return "Choose a limit."
  if (reason.length < 5 || reason.length > 500)
    return "Enter a reason of 5–500 characters."
  try {
    await profileRequest(`/admin/profiles/${id}/post-limit`, {
      method: "POST",
      operator: await actingOperator(),
      json: { posts_per_day: limit.value, reason },
    })
  } catch (error) {
    return problem(error, "The limit couldn’t be changed. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

/** Approve, reject or revoke a teacher's verification; every decision is recorded. */
export async function decideVerification(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const teacherId = String(form.get("teacher_id") || "")
  const decision = String(form.get("decision") || "")
  const text = String(form.get("text") || "").trim()
  if (!ID.test(teacherId) || !["approve", "reject", "revoke"].includes(decision))
    return "Reload and try again."
  if (decision !== "approve" && (text.length < 5 || text.length > 500))
    return "Enter a reason of 5–500 characters. The teacher sees it."
  if (text.length > 500) return "Keep the note under 500 characters."
  try {
    await profileRequest(`/admin/verifications/${teacherId}/${decision}`, {
      method: "POST",
      operator: await actingOperator(),
      json: decision === "approve" ? { note: text || null } : { reason: text },
    })
  } catch (error) {
    return problem(error, "That couldn’t be saved. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

/** Refunds are never automatic: an operator asks, with a reason, and is recorded. */
export async function refundGift(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!ID.test(id)) return "Reload and try again."
  if (reason.length < 5 || reason.length > 500)
    return "Enter a reason of 5–500 characters."
  try {
    await profileRequest(`/admin/gifts/${id}/refund`, {
      method: "POST",
      operator: await actingOperator(),
      json: { reason },
    })
  } catch (error) {
    return problem(error, "The refund couldn’t be started. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

/** A changed bank account was checked against the verified teacher: payouts may resume. */
export async function releasePayout(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("teacher_id") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!ID.test(id)) return "Reload and try again."
  if (reason.length < 5 || reason.length > 500)
    return "Say what you checked (5–500 characters)."
  try {
    await profileRequest(`/admin/payouts/${id}/release`, {
      method: "POST",
      operator: await actingOperator(),
      json: { reason },
    })
  } catch (error) {
    return problem(error, "That couldn’t be saved. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

/**
 * A refund whose outcome Paystack never made clear stays open; staff who have checked the Paystack
 * dashboard confirm no refund was made (recorded). The service checks Paystack's records again.
 */
export async function confirmNoRefund(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const id = String(form.get("id") || "")
  const reason = String(form.get("reason") || "").trim()
  if (!ID.test(id)) return "Reload and try again."
  if (reason.length < 5 || reason.length > 500)
    return "Say what you checked (5–500 characters)."
  try {
    await profileRequest(`/admin/gifts/${id}/refund-not-made`, {
      method: "POST",
      operator: await actingOperator(),
      json: { reason },
    })
  } catch (error) {
    return problem(error, "That couldn’t be saved. Reload and try again.")
  }
  revalidatePath("/admin/teacher-profiles")
  return null
}

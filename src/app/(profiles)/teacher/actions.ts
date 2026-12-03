"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import {
  ProfileRequestError,
  TEACHER_SESSION_SECONDS,
  profileRequest,
  teacherCookie,
} from "@/lib/teacher-profile"

export type SignInState =
  | { step: "email"; error?: string }
  | { step: "link"; email: string }
  | { step: "code"; email: string; error?: string }

function problem(error: unknown, fallback: string) {
  return error instanceof ProfileRequestError && error.detail ? error.detail : fallback
}

async function keepSession(token: string) {
  ;(await cookies()).set(teacherCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TEACHER_SESSION_SECONDS,
  })
}

/** Email first; the service decides whether this person gets a link (new) or a code (returning). */
export async function startSignIn(
  state: SignInState,
  form: FormData
): Promise<SignInState> {
  if (form.get("intent") === "restart") return { step: "email" }
  if (state.step === "code" && form.get("intent") === "code") {
    let session: { token: string }
    try {
      session = await profileRequest<{ token: string }>("/auth/code", {
        method: "POST",
        json: { email: state.email, code: String(form.get("code") || "") },
      })
    } catch (error) {
      return {
        ...state,
        error: problem(error, "We couldn’t sign you in. Please try again."),
      }
    }
    await keepSession(session.token)
    redirect("/teacher/profile")
  }
  const email = String(form.get("email") || "").trim()
  try {
    const result = await profileRequest<{ method: "link" | "code" }>("/auth/start", {
      method: "POST",
      json: { email },
    })
    return result.method === "code" ? { step: "code", email } : { step: "link", email }
  } catch (error) {
    return {
      step: "email",
      error: problem(error, "We couldn’t send the email. Please try again."),
    }
  }
}

/** The link in a new teacher's email: used only when they press Continue, never by a mail scanner. */
export async function finishLink(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  let session: { token: string }
  try {
    session = await profileRequest<{ token: string }>("/auth/link", {
      method: "POST",
      json: { token: String(form.get("token") || "") },
    })
  } catch (error) {
    return problem(error, "This link didn’t work. Ask for a new one.")
  }
  await keepSession(session.token)
  redirect("/teacher/profile")
}

export async function signOutTeacher() {
  try {
    await profileRequest("/auth/logout", { method: "POST", teacher: true })
  } catch {
    /* Clear the cookie regardless. */
  }
  ;(await cookies()).delete({ name: teacherCookie, path: "/" })
  redirect("/teacher")
}

export async function saveProfile(
  _state: string | null,
  form: FormData
): Promise<string | null> {
  const schools = form.getAll("past_school").map(String)
  const starts = form.getAll("past_start").map(String)
  const ends = form.getAll("past_end").map(String)
  const pastSchools = schools
    .map((school, index) => ({
      school: school.trim(),
      start_year: starts[index]?.trim() || null,
      end_year: ends[index]?.trim() || null,
    }))
    .filter((entry) => entry.school)
  try {
    await profileRequest("/me", {
      method: "PUT",
      teacher: true,
      json: {
        full_name: String(form.get("full_name") || ""),
        current_school: String(form.get("current_school") || ""),
        subjects: String(form.get("subjects") || "")
          .split(",")
          .map((subject) => subject.trim())
          .filter(Boolean),
        bio: String(form.get("bio") || ""),
        past_schools: pastSchools,
      },
    })
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 401) redirect("/teacher")
    return problem(error, "Your profile couldn’t be saved. Please try again.")
  }
  revalidatePath("/teacher/profile")
  return "Saved"
}

export async function removePhoto() {
  try {
    await profileRequest("/me/photo", { method: "DELETE", teacher: true })
  } catch {
    /* The page shows the photo still there. */
  }
  revalidatePath("/teacher/profile")
}

export async function publishPost(
  _state: { ok: boolean; message: string } | null,
  form: FormData
): Promise<{ ok: boolean; message: string } | null> {
  let emailed = 0
  try {
    const result = await profileRequest<{ emailed: number }>("/me/posts", {
      method: "POST",
      teacher: true,
      json: {
        // Formatted (cleaned by the service) when the editor sent HTML; plain text otherwise.
        ...(form.get("body_html") !== null
          ? { body_html: String(form.get("body_html")) }
          : { body: String(form.get("body") || "") }),
        photo_id: String(form.get("photo_id") || "") || null,
      },
    })
    emailed = result.emailed
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 401) redirect("/teacher")
    return {
      ok: false,
      message: problem(error, "Your post couldn’t be published. Please try again."),
    }
  }
  revalidatePath("/teacher/profile")
  return {
    ok: true,
    message:
      emailed === 0
        ? "Posted. It’s on your page; you have no followers to email yet."
        : `Posted. We’re emailing it to your ${emailed === 1 ? "follower" : `${emailed} followers`}.`,
  }
}

export async function deletePost(form: FormData) {
  const id = String(form.get("id") || "")
  if (!/^[0-9a-f-]{36}$/.test(id)) return
  try {
    await profileRequest(`/me/posts/${id}`, { method: "DELETE", teacher: true })
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 401) redirect("/teacher")
    /* Already gone: the refreshed list shows it. */
  }
  revalidatePath("/teacher/profile")
}

export async function submitVerification(): Promise<{
  ok: boolean
  message: string
} | null> {
  try {
    await profileRequest("/me/verification/submit", { method: "POST", teacher: true })
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 401) redirect("/teacher")
    return {
      ok: false,
      message: problem(error, "That didn’t go through. Please try again."),
    }
  }
  revalidatePath("/teacher/profile")
  return { ok: true, message: "Sent" }
}

type PayoutResult = { ok: boolean; message: string; accountName?: string } | null

function accountFields(form: FormData) {
  return {
    bank_code: String(form.get("bank_code") || ""),
    account_number: String(form.get("account_number") || "").replace(/\s/g, ""),
  }
}

/** Look the account name up with the bank, so the teacher can check it before saving. */
export async function checkPayoutAccount(
  _state: PayoutResult,
  form: FormData
): Promise<PayoutResult> {
  try {
    const result = await profileRequest<{ account_name: string }>("/me/payout/resolve", {
      method: "POST",
      teacher: true,
      json: accountFields(form),
    })
    return { ok: true, message: "Found", accountName: result.account_name }
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 401) redirect("/teacher")
    return {
      ok: false,
      message: problem(error, "The account couldn’t be checked. Please try again."),
    }
  }
}

export async function savePayoutAccount(
  _state: PayoutResult,
  form: FormData
): Promise<PayoutResult> {
  try {
    await profileRequest("/me/payout", {
      method: "PUT",
      teacher: true,
      json: accountFields(form),
    })
  } catch (error) {
    if (error instanceof ProfileRequestError && error.status === 401) redirect("/teacher")
    return {
      ok: false,
      message: problem(error, "Your account couldn’t be saved. Please try again."),
    }
  }
  revalidatePath("/teacher/profile")
  return { ok: true, message: "Saved" }
}

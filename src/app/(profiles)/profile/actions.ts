"use server"

import { redirect } from "next/navigation"
import {
  ProfileRequestError,
  profileRequest,
  rememberFollowing,
} from "@/lib/teacher-profile"

export type FormResult = { ok: boolean; message: string } | null

const HANDLE = /^[a-z0-9]+(-[a-z0-9]+)*$/

function problem(error: unknown, fallback: string) {
  return error instanceof ProfileRequestError && error.detail ? error.detail : fallback
}

export async function followTeacher(
  _state: FormResult,
  form: FormData
): Promise<FormResult> {
  const handle = String(form.get("handle") || "")
  if (!HANDLE.test(handle))
    return { ok: false, message: "This profile could not be found." }
  try {
    await profileRequest(`/profiles/${handle}/follow`, {
      method: "POST",
      json: {
        name: String(form.get("name") || ""),
        email: String(form.get("email") || ""),
        start_year: String(form.get("start_year") || "") || null,
        end_year: String(form.get("end_year") || "") || null,
      },
    })
  } catch (error) {
    return {
      ok: false,
      message: problem(error, "Something went wrong. Please try again."),
    }
  }
  return {
    ok: true,
    message:
      "Almost done: check your email and open the link to confirm you’re following.",
  }
}

export async function reportProfile(
  _state: FormResult,
  form: FormData
): Promise<FormResult> {
  const handle = String(form.get("handle") || "")
  if (!HANDLE.test(handle))
    return { ok: false, message: "This profile could not be found." }
  try {
    await profileRequest(`/profiles/${handle}/report`, {
      method: "POST",
      json: {
        reason: String(form.get("reason") || ""),
        email: String(form.get("email") || ""),
        post_id: String(form.get("post_id") || "") || null,
      },
    })
  } catch (error) {
    return {
      ok: false,
      message: problem(error, "Your report couldn’t be sent. Please try again."),
    }
  }
  return { ok: true, message: "Thank you. Our team will look at this profile." }
}

export async function confirmFollow(
  _state: FormResult,
  form: FormData
): Promise<FormResult> {
  try {
    const result = await profileRequest<{ full_name: string; handle: string }>(
      "/followers/confirm",
      {
        method: "POST",
        json: { token: String(form.get("token") || "") },
      }
    )
    await rememberFollowing(result.handle, true)
    return { ok: true, message: `${result.full_name}|${result.handle}` }
  } catch (error) {
    return {
      ok: false,
      message: problem(error, "This link didn’t work. Please try again."),
    }
  }
}

export async function unsubscribe(
  _state: FormResult,
  form: FormData
): Promise<FormResult> {
  try {
    const result = await profileRequest<{ full_name: string; handle?: string }>(
      "/followers/unsubscribe",
      {
        method: "POST",
        json: {
          follower: String(form.get("follower") || ""),
          signature: String(form.get("signature") || ""),
        },
      }
    )
    if (result.handle) await rememberFollowing(result.handle, false)
    return {
      ok: true,
      message: `You won’t get any more emails about ${result.full_name}.`,
    }
  } catch (error) {
    return {
      ok: false,
      message: problem(error, "This link didn’t work. Please try again."),
    }
  }
}

export async function likePost(_state: FormResult, form: FormData): Promise<FormResult> {
  const post = String(form.get("post") || "")
  if (!/^[0-9a-f-]{36}$/.test(post))
    return { ok: false, message: "This link is not valid." }
  try {
    const result = await profileRequest<{ full_name: string; handle: string }>(
      `/posts/${post}/like`,
      {
        method: "POST",
        json: {
          follower: String(form.get("follower") || ""),
          signature: String(form.get("signature") || ""),
        },
      }
    )
    return { ok: true, message: `${result.full_name}|${result.handle}|${post}` }
  } catch (error) {
    return {
      ok: false,
      message: problem(error, "This link didn’t work. Please try again."),
    }
  }
}

/** Start a gift: the profile service records it and Paystack's payment page takes over. */
export async function startGift(_state: FormResult, form: FormData): Promise<FormResult> {
  const handle = String(form.get("handle") || "")
  if (!HANDLE.test(handle))
    return { ok: false, message: "This profile could not be found." }
  const chosen = String(form.get("amount") || "")
  const amount = chosen === "other" ? String(form.get("other_amount") || "") : chosen
  let url: string
  try {
    const result = await profileRequest<{ authorization_url: string }>(
      `/profiles/${handle}/gifts`,
      {
        method: "POST",
        json: {
          amount: amount.replace(/[,\s₦]/g, ""),
          email: String(form.get("email") || ""),
          name: String(form.get("name") || ""),
          message: String(form.get("message") || ""),
        },
      }
    )
    url = result.authorization_url
  } catch (error) {
    return {
      ok: false,
      message: problem(error, "Something went wrong. Please try again."),
    }
  }
  // Only ever Paystack's own checkout.
  if (!/^https:\/\/([a-z0-9-]+\.)*paystack\.(co|com)\//.test(url))
    return {
      ok: false,
      message: "Payments are unavailable right now. Please try again later.",
    }
  redirect(url)
}

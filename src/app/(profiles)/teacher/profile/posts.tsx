"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { deletePost, publishPost } from "../actions"
import { button, field } from "../../profile/forms"

const MAX_LENGTH = 2000

/** Write a post, optionally with a photo; it goes on the page and to every follower by email. */
export function PostComposer({
  followerCount,
  allowance,
}: {
  followerCount: number
  allowance: { per_day: number; remaining: number } | null
}) {
  const usedUp = allowance !== null && allowance.remaining === 0
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const [text, setText] = useState("")
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const previewUrl = useRef<string | null>(null)
  function choosePhoto(file: File | null) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
    previewUrl.current = file ? URL.createObjectURL(file) : null
    setPhoto(file)
    setPreview(previewUrl.current)
    if (!file && fileInput.current) fileInput.current.value = ""
  }
  useEffect(
    () => () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
    },
    []
  )
  const [result, action, pending] = useActionState(
    async (previous: Awaited<ReturnType<typeof publishPost>>, form: FormData) => {
      if (photo) {
        // The photo goes up first; the post then refers to it.
        const response = await fetch("/teacher/posts/photo", {
          method: "PUT",
          headers: { "content-type": photo.type },
          body: photo,
        }).catch(() => null)
        if (response?.status === 401) {
          router.push("/teacher")
          return previous
        }
        const payload = (await response?.json().catch(() => null)) as {
          id?: string
          message?: string
        } | null
        if (!response?.ok || !payload?.id)
          return {
            ok: false,
            message:
              payload?.message || "The photo couldn’t be uploaded. Please try again.",
          }
        form.set("photo_id", payload.id)
      }
      const outcome = await publishPost(previous, form)
      // A published post clears the box; a refused one keeps what was typed.
      if (outcome?.ok) {
        setText("")
        choosePhoto(null)
      }
      return outcome
    },
    null
  )

  return (
    <form action={action} className="mt-4 space-y-3">
      <label className="block text-sm font-semibold">
        Share something with your followers
        <textarea
          name="body"
          required
          maxLength={MAX_LENGTH}
          rows={4}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="A class update, a congratulations, a resource…"
          className={field}
        />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
        <span>
          {text.length}/{MAX_LENGTH}
        </span>
        <span>
          {followerCount === 0
            ? "You have no followers yet. Posts still show on your page."
            : `Emailed to your ${followerCount === 1 ? "follower" : `${followerCount} followers`}.`}
        </span>
      </div>
      {preview && (
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Photo to post"
            className="h-24 w-24 rounded-xl object-cover"
          />
          <button
            type="button"
            onClick={() => choosePhoto(null)}
            className="text-sm text-slate-500 underline"
          >
            Remove photo
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={pending || usedUp} className={button}>
          {pending ? "Posting…" : "Post"}
        </button>
        <label className="cursor-pointer text-sm font-semibold text-red-700 hover:underline">
          {photo ? "Change photo" : "Add a photo"}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={pending}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null
              setPhotoError(null)
              if (file && file.size > 2 * 1024 * 1024) {
                event.target.value = ""
                return setPhotoError("The photo must be 2 MB or smaller.")
              }
              choosePhoto(file)
            }}
          />
        </label>
        <span className="text-xs text-slate-500">JPEG, PNG or WebP, up to 2 MB.</span>
      </div>
      {allowance && (
        <p className="text-sm text-slate-500">
          {usedUp
            ? `You’ve used today’s ${allowance.per_day} post${allowance.per_day === 1 ? "" : "s"}. You can post again within 24 hours of your earliest one today.`
            : `${allowance.remaining} of ${allowance.per_day} post${allowance.per_day === 1 ? "" : "s"} left today.`}
        </p>
      )}
      {photoError && (
        <p role="alert" className="text-sm text-red-700">
          {photoError}
        </p>
      )}
      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={`rounded-xl px-4 py-3 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}
        >
          {result.message}
        </p>
      )}
    </form>
  )
}

export function DeletePostButton({ id }: { id: string }) {
  return (
    <form
      action={deletePost}
      onSubmit={(event) => {
        if (
          !confirm(
            "Delete this post? It comes off your page, and emails not yet sent are cancelled."
          )
        )
          event.preventDefault()
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="text-sm text-slate-500 underline hover:text-red-700">
        Delete
      </button>
    </form>
  )
}

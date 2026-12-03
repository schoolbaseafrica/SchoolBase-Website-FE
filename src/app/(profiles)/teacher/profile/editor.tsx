"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import type { PastSchool, TeacherMe } from "@/lib/teacher-profile"
import { removePhoto, saveProfile } from "../actions"
import { button, field } from "../../profile/forms"

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
      <input
        readOnly
        value={url}
        aria-label="Your profile link"
        className={`${field} mt-0 min-w-0 flex-1`}
      />
      <button
        type="button"
        className={button}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
          } catch {
            /* The link stays selectable in the box. */
          }
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  )
}

export function PhotoEditor({
  hasPhoto,
  version,
}: {
  hasPhoto: boolean
  version: string | null
}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function upload(file: File) {
    setError(null)
    if (file.size > 2 * 1024 * 1024) return setError("The photo must be 2 MB or smaller.")
    setBusy(true)
    try {
      const response = await fetch("/teacher/photo", {
        method: "PUT",
        headers: { "content-type": file.type },
        body: file,
      })
      if (response.status === 401) return router.push("/teacher")
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        return setError(payload?.message || "Upload failed. Please try again.")
      }
      router.refresh()
    } catch {
      setError("Upload failed. Please try again.")
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ""
    }
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4">
      {hasPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/teacher/photo?v=${encodeURIComponent(version ?? "0")}`}
          alt="Your photo"
          className="h-20 w-20 rounded-full object-cover"
        />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-xs text-slate-500">
          No photo
        </div>
      )}
      <div className="flex flex-col gap-1">
        <label className="cursor-pointer text-sm font-semibold text-red-700 hover:underline">
          {busy ? "Uploading…" : hasPhoto ? "Change photo" : "Add a photo"}
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void upload(file)
            }}
          />
        </label>
        {hasPhoto && (
          <form action={removePhoto}>
            <button className="text-sm text-slate-500 underline">Remove photo</button>
          </form>
        )}
        <span className="text-xs text-slate-500">JPEG, PNG or WebP, up to 2 MB.</span>
        {error && (
          <span role="alert" className="text-sm text-red-700">
            {error}
          </span>
        )}
      </div>
    </div>
  )
}

export function ProfileEditor({ me }: { me: TeacherMe }) {
  const [message, action, pending] = useActionState(saveProfile, null)
  // Rows keep their own ids so removing one doesn't shift the typed values into another.
  const nextId = useRef(me.past_schools.length)
  const [schools, setSchools] = useState<(PastSchool & { id: number })[]>(
    me.past_schools.map((school, index) => ({ ...school, id: index }))
  )
  // After a save React clears the form back to its starting values, so start the rows again from
  // what was saved; fresh ids make each row's inputs pick up the saved text.
  const saved = JSON.stringify(me.past_schools)
  useEffect(() => {
    const rows = JSON.parse(saved) as PastSchool[]
    setSchools(rows.map((school) => ({ ...school, id: nextId.current++ })))
  }, [saved])
  return (
    <form action={action} className="mt-6 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Full name
          <input
            name="full_name"
            required
            minLength={2}
            maxLength={80}
            defaultValue={me.full_name ?? ""}
            autoComplete="name"
            className={field}
          />
          {!me.handle && (
            <span className="mt-1 block text-xs font-normal text-slate-500">
              Your page address is made from your name when you first save, and doesn’t
              change after.
            </span>
          )}
        </label>
        <label className="text-sm font-semibold">
          School you teach at now
          <input
            name="current_school"
            required
            minLength={2}
            maxLength={120}
            defaultValue={me.current_school ?? ""}
            className={field}
          />
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Subjects{" "}
        <span className="font-normal text-slate-500">(separate with commas)</span>
        <input
          name="subjects"
          maxLength={450}
          defaultValue={me.subjects.join(", ")}
          placeholder="Mathematics, Further Mathematics"
          className={field}
        />
      </label>
      <label className="block text-sm font-semibold">
        About you <span className="font-normal text-slate-500">(optional)</span>
        <textarea
          name="bio"
          maxLength={600}
          rows={4}
          defaultValue={me.bio ?? ""}
          className={field}
        />
      </label>
      <fieldset>
        <legend className="text-sm font-semibold">
          Schools you taught at before{" "}
          <span className="font-normal text-slate-500">(optional)</span>
        </legend>
        <div className="mt-2 space-y-3">
          {schools.map((school, index) => (
            <div
              key={school.id}
              className="grid grid-cols-[1fr_5.5rem_5.5rem_auto] items-end gap-2"
            >
              <label className="text-xs text-slate-600">
                School
                <input
                  name="past_school"
                  required
                  maxLength={120}
                  defaultValue={school.school}
                  className={field}
                />
              </label>
              <label className="text-xs text-slate-600">
                From
                <input
                  name="past_start"
                  type="number"
                  min={1940}
                  max={2100}
                  defaultValue={school.start_year ?? ""}
                  className={field}
                />
              </label>
              <label className="text-xs text-slate-600">
                To
                <input
                  name="past_end"
                  type="number"
                  min={1940}
                  max={2100}
                  defaultValue={school.end_year ?? ""}
                  className={field}
                />
              </label>
              <button
                type="button"
                aria-label={`Remove earlier school ${index + 1}`}
                onClick={() =>
                  setSchools(schools.filter((other) => other.id !== school.id))
                }
                className="mb-3 px-2 text-slate-500 hover:text-red-700"
              >
                ✕
              </button>
            </div>
          ))}
          {schools.length < 10 && (
            <button
              type="button"
              onClick={() =>
                setSchools([
                  ...schools,
                  { id: nextId.current++, school: "", start_year: null, end_year: null },
                ])
              }
              className="text-sm font-semibold text-red-700 hover:underline"
            >
              + Add a school
            </button>
          )}
        </div>
      </fieldset>
      <div className="flex items-center gap-4">
        <button disabled={pending} className={button}>
          {pending ? "Saving…" : "Save"}
        </button>
        {message && (
          <p
            role={message === "Saved" ? "status" : "alert"}
            className={
              message === "Saved" ? "text-sm text-green-700" : "text-sm text-red-700"
            }
          >
            {message}
          </p>
        )}
      </div>
    </form>
  )
}

"use client"

import { useActionState, useState } from "react"
import { useRouter } from "next/navigation"
import type { Verification } from "@/lib/teacher-profile"
import { submitVerification } from "../actions"
import { button } from "../../profile/forms"

const DOCUMENTS = [
  {
    kind: "identity",
    title: "Who you are",
    hint: "NIN slip, voter’s card, driver’s licence or international passport",
  },
  {
    kind: "teaching",
    title: "That you teach",
    hint: "TRCN certificate, school staff ID card or appointment letter",
  },
] as const

function size(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * Before any money reaches a teacher, SchoolBase checks who they are. Two documents, reviewed by
 * staff; stored encrypted and deleted 30 days after the decision.
 */
export function VerificationPanel({ verification }: { verification: Verification }) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, submit, submitting] = useActionState(submitVerification, null)
  const canChange = verification.status === "none" || verification.status === "rejected"
  const have = new Map(verification.documents.map((doc) => [doc.kind, doc]))

  async function upload(kind: string, file: File) {
    setError(null)
    if (file.size > 5 * 1024 * 1024) return setError("The file must be 5 MB or smaller.")
    setBusy(kind)
    try {
      const response = await fetch(`/teacher/verification/${kind}`, {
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
      setBusy(null)
    }
  }

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold">
        Get verified{" "}
        {verification.status === "verified" && (
          <span className="ml-1 rounded-full bg-green-50 px-3 py-1 align-middle text-sm font-semibold text-green-800">
            ✓ Verified
          </span>
        )}
      </h2>

      {verification.status === "verified" ? (
        <p className="mt-2 text-slate-600">
          SchoolBase has checked who you are. Your page shows a “Verified teacher” badge.
        </p>
      ) : verification.status === "pending" ? (
        <p role="status" className="mt-2 rounded-xl bg-blue-50 px-4 py-3 text-blue-900">
          Thank you. Our team is checking your documents and will update this page.
        </p>
      ) : (
        <>
          <p className="mt-2 text-slate-600">
            Before any gift or support money can reach you, our team checks who you are.
            Upload two documents. They’re stored encrypted, seen only by SchoolBase staff,
            and deleted 30 days after we decide.
          </p>
          {verification.note && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-amber-900"
            >
              {verification.note}
            </p>
          )}
        </>
      )}

      {verification.status !== "verified" && (
        <ul className="mt-4 space-y-3">
          {DOCUMENTS.map((document) => {
            const current = have.get(document.kind)
            return (
              <li
                key={document.kind}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{document.title}</p>
                  <p className="text-sm text-slate-500">{document.hint}</p>
                  {current && (
                    <p className="mt-1 text-sm text-green-800">
                      ✓ Uploaded (
                      {current.content_type === "application/pdf" ? "PDF" : "photo"},{" "}
                      {size(current.size_bytes)})
                    </p>
                  )}
                </div>
                {canChange && (
                  <label className="cursor-pointer text-sm font-semibold text-red-700 hover:underline">
                    {busy === document.kind
                      ? "Uploading…"
                      : current
                        ? "Replace"
                        : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={`Upload a document showing ${document.title.toLowerCase()}`}
                      className="sr-only"
                      disabled={busy !== null}
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        event.target.value = ""
                        if (file) void upload(document.kind, file)
                      }}
                    />
                  </label>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {canChange && (
        <p className="mt-2 text-xs text-slate-500">
          A clear photo or scan (JPEG, PNG or WebP), up to 5 MB each.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {canChange && (
        <form action={submit} className="mt-4">
          <button
            disabled={submitting || !have.has("identity") || !have.has("teaching")}
            className={button}
          >
            {submitting ? "Sending…" : "Send for checking"}
          </button>
          {result && !result.ok && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {result.message}
            </p>
          )}
        </form>
      )}
    </section>
  )
}

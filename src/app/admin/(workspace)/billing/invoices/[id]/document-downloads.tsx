"use client"

import { useState } from "react"
import type { BillingInvoiceDetail } from "@/lib/platform-admin"
import { downloadSubscriptionDocument } from "@/lib/subscription-documents"

/** The same PDFs the school downloads. */
export function DocumentDownloads({ detail }: { detail: BillingInvoiceDetail }) {
  const [error, setError] = useState("")
  const button =
    "rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50"
  const download = (kind: "invoice" | "statement" | "receipt") => {
    setError("")
    downloadSubscriptionDocument(detail, kind).catch(() =>
      setError("The document could not be made. Reload and try again.")
    )
  }
  return (
    <div className="flex max-w-md flex-wrap justify-end gap-2">
      <button type="button" className={button} onClick={() => download("invoice")}>
        Download invoice
      </button>
      {detail.receipts.length > 0 && (
        <button type="button" className={button} onClick={() => download("receipt")}>
          Download receipt
        </button>
      )}
      <button type="button" className={button} onClick={() => download("statement")}>
        Download statement
      </button>
      {error && (
        <p role="alert" className="w-full text-right text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

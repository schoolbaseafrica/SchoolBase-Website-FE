// SchoolBase subscription documents: the invoice (with every dated change
// since it was issued), the statement of account (a running balance), and a
// receipt for each payment. The same file is used by the school app and the
// platform console; the money logic is in subscription-ledger.ts.
import {
  adjustedTotal,
  adjustedVat,
  awaitingRefund,
  balanceAfter,
  ledger,
  paymentMethod,
  refunded,
  type SubscriptionDetail,
} from "./subscription-ledger"

type Kind = "invoice" | "statement" | "receipt"

const LEFT = 16
const RIGHT = 194
const INK: [number, number, number] = [15, 23, 42]
const MUTED: [number, number, number] = [100, 116, 139]
const RULE: [number, number, number] = [226, 232, 240]

/** 1500000 -> "15,000.00" (the built-in PDF font has no naira sign). */
const amount = (kobo: number) =>
  (kobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
const ngn = (kobo: number) => `NGN ${amount(kobo)}`
const signed = (kobo: number) => (kobo < 0 ? `-${amount(-kobo)}` : amount(kobo))
const day = (value: string) =>
  new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value
  ).toLocaleDateString("en-GB", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
  })
const balanceText = (kobo: number) =>
  kobo < 0 ? `${amount(-kobo)} in credit` : amount(kobo)

/** The VAT inside each original line; the last line takes any rounding. */
function lineVat(detail: SubscriptionDetail): number[] {
  const { lines, invoice } = detail
  const total = lines.reduce((sum, line) => sum + line.amount_kobo, 0)
  let left = invoice.vat_kobo
  return lines.map((line, index) => {
    if (index === lines.length - 1 || total === 0) return left
    const share = Math.round((invoice.vat_kobo * line.amount_kobo) / total)
    left -= share
    return share
  })
}

export async function downloadSubscriptionDocument(
  detail: SubscriptionDetail,
  kind: Kind,
  receiptId?: string
) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ])
  const pdf = new jsPDF({ unit: "mm", format: "a4" })
  const { invoice } = detail
  const receipt = receiptId
    ? detail.receipts.find((item) => item.id === receiptId)
    : undefined
  if (kind === "receipt" && !receipt)
    throw new Error("That payment was not found on this invoice")
  const school = invoice.school_name ?? "Your school"
  const after = () =>
    (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
  const table = {
    theme: "grid" as const,
    styles: {
      fontSize: 9,
      cellPadding: 2,
      textColor: INK,
      lineColor: RULE,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [241, 245, 249] as [number, number, number],
      textColor: INK,
      fontStyle: "bold" as const,
    },
    margin: { left: LEFT, right: 210 - RIGHT },
  }
  const heading = (text: string, y: number) => {
    if (y > 260) {
      pdf.addPage()
      y = 20
    }
    pdf
      .setFont("helvetica", "bold")
      .setFontSize(11)
      .setTextColor(...INK)
      .text(text, LEFT, y)
    return y + 3
  }
  const figures = (rows: Array<[string, string, boolean?]>, y: number) => {
    autoTable(pdf, {
      startY: y,
      theme: "plain",
      body: rows.map(([label, value, strong]) => [
        { content: label, styles: { fontStyle: strong ? "bold" : "normal" } },
        {
          content: value,
          styles: { halign: "right", fontStyle: strong ? "bold" : "normal" },
        },
      ]),
      styles: { fontSize: 9.5, cellPadding: 1.4, textColor: INK },
      margin: { left: 112, right: 210 - RIGHT },
    })
    return after()
  }

  // Seller on the left, document on the right.
  const issuer = detail.issuer ?? {
    name: "SchoolBase",
    address: null,
    email: null,
    phone: null,
    tin: null,
    vat_number: null,
  }
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(16)
    .setTextColor(...INK)
    .text(issuer.name, LEFT, 20)
  pdf
    .setFont("helvetica", "normal")
    .setFontSize(8.5)
    .setTextColor(...MUTED)
  let y = 25
  for (const text of [
    issuer.address,
    [issuer.email, issuer.phone].filter(Boolean).join(" · ") || null,
    issuer.tin ? `TIN ${issuer.tin}` : null,
    issuer.vat_number ? `VAT no. ${issuer.vat_number}` : null,
  ]) {
    if (!text) continue
    const wrapped = pdf.splitTextToSize(text, 92) as string[]
    pdf.text(wrapped, LEFT, y)
    y += wrapped.length * 4
  }
  const title =
    kind === "invoice"
      ? "INVOICE"
      : kind === "statement"
        ? "STATEMENT OF ACCOUNT"
        : "PAYMENT RECEIPT"
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(15)
    .setTextColor(...INK)
    .text(title, RIGHT, 20, { align: "right" })
  const meta: Array<[string, string]> =
    kind === "invoice"
      ? [
          ["Invoice no.", invoice.number],
          ["Issued", day(invoice.issued_at)],
          ["Due", day(invoice.due_on)],
        ]
      : kind === "statement"
        ? [
            ["Invoice no.", invoice.number],
            ["As at", day(new Date().toISOString())],
          ]
        : [
            ["Receipt no.", receipt!.reference],
            ["Received", day(receipt!.paid_at)],
            ["Invoice no.", invoice.number],
          ]
  pdf.setFontSize(9)
  meta.forEach(([label, value], index) => {
    pdf
      .setFont("helvetica", "normal")
      .setTextColor(...MUTED)
      .text(label, 150, 27 + index * 5, { align: "right" })
    pdf
      .setFont("helvetica", "bold")
      .setTextColor(...INK)
      .text(value, RIGHT, 27 + index * 5, { align: "right" })
  })

  // Status, so a paid, cancelled or late invoice reads as such at a glance.
  const stamp =
    invoice.status === "void"
      ? { text: "CANCELLED", color: MUTED }
      : invoice.status === "paid"
        ? { text: "PAID", color: [21, 128, 61] as [number, number, number] }
        : invoice.status === "overdue"
          ? { text: "OVERDUE", color: [185, 28, 28] as [number, number, number] }
          : null
  if (stamp && kind !== "receipt") {
    pdf
      .setFont("helvetica", "bold")
      .setFontSize(12)
      .setTextColor(...stamp.color)
    pdf.text(stamp.text, RIGHT, 27 + meta.length * 5 + 3, { align: "right" })
  }

  y = Math.max(y, 27 + meta.length * 5 + 6) + 4
  pdf.setDrawColor(...RULE).line(LEFT, y, RIGHT, y)
  y += 7
  pdf
    .setFont("helvetica", "normal")
    .setFontSize(8.5)
    .setTextColor(...MUTED)
    .text(kind === "receipt" ? "RECEIVED FROM" : "BILLED TO", LEFT, y)
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(11)
    .setTextColor(...INK)
    .text(school, LEFT, y + 5.5)
  pdf
    .setFont("helvetica", "normal")
    .setFontSize(9)
    .text(
      `SchoolBase subscription, ${invoice.period_label} (${day(invoice.period_starts_on)} to ${day(invoice.period_ends_on)})`,
      LEFT,
      y + 10.5
    )
  y += 18

  const entries = ledger(detail)
  const refundDue = awaitingRefund(detail)
  const givenBack = refunded(detail)
  const total = adjustedTotal(invoice)
  const vat = adjustedVat(detail)
  const closing = entries.length ? entries[entries.length - 1].balance_kobo : 0

  if (kind === "invoice") {
    const vats = lineVat(detail)
    autoTable(pdf, {
      ...table,
      startY: y,
      head: [["Description", "Amount excl. VAT", "VAT", "Amount"]],
      body: detail.lines.map((line, index) => [
        line.description,
        amount(line.amount_kobo - vats[index]),
        amount(vats[index]),
        amount(line.amount_kobo),
      ]),
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
        3: { halign: "right" },
      },
    })
    y = after() + 8
    if (detail.adjustments.length) {
      y = heading("Changes since this invoice was issued", y)
      autoTable(pdf, {
        ...table,
        startY: y,
        head: [["Date", "Change", "Excl. VAT", "VAT", "Amount"]],
        body: detail.adjustments.map((item) => {
          const sign = item.kind === "credit" ? -1 : 1
          return [
            day(item.created_at),
            `${item.kind === "credit" ? "Credit" : "Charge"}: ${item.reason}`,
            item.vat_kobo === undefined
              ? "-"
              : signed(sign * (item.amount_kobo - item.vat_kobo)),
            item.vat_kobo === undefined ? "-" : signed(sign * item.vat_kobo),
            signed(sign * item.amount_kobo),
          ]
        }),
        columnStyles: {
          0: { cellWidth: 24 },
          2: { halign: "right" },
          3: { halign: "right" },
          4: { halign: "right" },
        },
      })
      y = after() + 6
    }
    if (detail.receipts.length) {
      y = heading("Payments received", y)
      autoTable(pdf, {
        ...table,
        startY: y,
        head: [["Date", "Method", "Reference", "Amount"]],
        body: detail.receipts.map((item) => [
          day(item.paid_at),
          paymentMethod(item),
          item.reference,
          amount(item.amount_kobo),
        ]),
        columnStyles: { 0: { cellWidth: 24 }, 3: { halign: "right" } },
      })
      y = after() + 4
    }
    const rows: Array<[string, string, boolean?]> = [
      ["Invoice total (VAT included)", ngn(invoice.total_kobo)],
    ]
    if (detail.adjustments.length) {
      if (invoice.charges_kobo) rows.push(["Charges added", ngn(invoice.charges_kobo)])
      if (invoice.credits_kobo) rows.push(["Credits", `-${ngn(invoice.credits_kobo)}`])
      rows.push(["Amended total", ngn(total), true])
    }
    if (vat !== null) rows.push(["of which VAT", ngn(vat)])
    rows.push(["Paid", ngn(invoice.paid_kobo)])
    if (givenBack) rows.push(["Refunded to the school", ngn(givenBack)])
    if (invoice.status === "void")
      rows.push(["Cancelled", invoice.void_reason ?? "", true])
    else if (closing < 0) rows.push(["In credit", ngn(-closing), true])
    else rows.push(["Balance due", ngn(invoice.outstanding_kobo), true])
    y = figures(rows, y)
    if (refundDue) {
      pdf
        .setFont("helvetica", "normal")
        .setFontSize(9)
        .setTextColor(...INK)
      pdf.text(
        `${ngn(refundDue)} paid beyond this invoice is awaiting refund to the school.`,
        LEFT,
        y + 6
      )
    }
  } else if (kind === "statement") {
    autoTable(pdf, {
      ...table,
      startY: y,
      head: [["Date", "Details", "Charged", "Paid or credited", "Balance"]],
      body: entries.map((entry) => [
        day(entry.at),
        entry.description,
        entry.debit_kobo ? amount(entry.debit_kobo) : "",
        entry.credit_kobo ? amount(entry.credit_kobo) : "",
        balanceText(entry.balance_kobo),
      ]),
      columnStyles: {
        0: { cellWidth: 24 },
        2: { halign: "right" },
        3: { halign: "right" },
        4: { halign: "right", cellWidth: 32 },
      },
    })
    y = after() + 4
    const rows: Array<[string, string, boolean?]> = [
      ["Amended total (VAT included)", ngn(total)],
      ...(vat !== null ? [["of which VAT", ngn(vat)] as [string, string]] : []),
      ["Paid", ngn(invoice.paid_kobo)],
      ...(givenBack
        ? [["Refunded to the school", ngn(givenBack)] as [string, string]]
        : []),
      closing < 0
        ? ["In credit", ngn(-closing), true]
        : ["Balance due", ngn(Math.max(closing, 0)), true],
    ]
    if (refundDue) rows.push(["Awaiting refund", ngn(refundDue)])
    figures(rows, y)
  } else if (receipt) {
    autoTable(pdf, {
      ...table,
      startY: y,
      head: [["Description", "Amount"]],
      body: [
        [
          `Payment towards invoice ${invoice.number}, ${invoice.period_label}`,
          ngn(receipt.amount_kobo),
        ],
      ],
      columnStyles: { 1: { halign: "right", cellWidth: 40 } },
    })
    y = after() + 4
    const balance = balanceAfter(detail, receipt.id)
    const rows: Array<[string, string, boolean?]> = [
      ["Amount received", ngn(receipt.amount_kobo), true],
      ["Method", paymentMethod(receipt)],
      ["Reference", receipt.reference],
    ]
    if (balance !== null)
      rows.push([
        balance < 0 ? "In credit after this payment" : "Balance after this payment",
        ngn(Math.abs(balance)),
      ])
    const excess = detail.overpayments.find((item) => item.receipt_id === receipt.id)
    if (excess)
      rows.push([
        "Beyond what was owed",
        `${ngn(excess.amount_kobo)} (${excess.refunded_at ? `refunded ${day(excess.refunded_at)}` : "awaiting refund"})`,
      ])
    y = figures(rows, y)
    pdf
      .setFont("helvetica", "normal")
      .setFontSize(9)
      .setTextColor(...INK)
    pdf.text(
      "Thank you. The statement of account shows this invoice's current balance.",
      LEFT,
      y + 8
    )
  }

  // Footer on every page.
  const pages = pdf.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page)
    pdf
      .setFont("helvetica", "normal")
      .setFontSize(7.5)
      .setTextColor(...MUTED)
    pdf.text(
      `Amounts in Nigerian naira (NGN) and include VAT. Generated ${day(new Date().toISOString())}.`,
      LEFT,
      288
    )
    pdf.text(`Page ${page} of ${pages}`, RIGHT, 288, { align: "right" })
  }

  const safe = (value: string) => value.replace(/[^a-zA-Z0-9-]/g, "-")
  pdf.save(
    `SchoolBase-${kind}-${safe(invoice.number)}${receipt ? `-${safe(receipt.reference).slice(0, 40)}` : ""}.pdf`
  )
}

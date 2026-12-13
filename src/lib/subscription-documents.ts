// SchoolBase subscription documents: the invoice (every item, charge and
// credit), the statement of account (a running balance), and a receipt for
// each payment. The same file is used by the school app and the platform
// console; the money logic is in subscription-ledger.ts.
import {
  DEFAULT_ISSUER,
  adjustedTotal,
  adjustedVat,
  awaitingRefund,
  balanceAfter,
  excessNote,
  invoiceItems,
  ledger,
  paymentMethod,
  refunded,
  vatLabel,
  type SubscriptionDetail,
} from "./subscription-ledger"

type Kind = "invoice" | "statement" | "receipt"
type Colour = [number, number, number]

const LEFT = 16
const RIGHT = 194
const WIDTH = RIGHT - LEFT
const BRAND: Colour = [218, 55, 67]
const BRAND_TINT: Colour = [253, 236, 238]
const INK: Colour = [15, 23, 42]
const MUTED: Colour = [100, 116, 139]
const RULE: Colour = [226, 232, 240]
const PANEL: Colour = [248, 250, 252]
const GREEN: Colour = [21, 128, 61]
const AMBER: Colour = [180, 83, 9]
const RED: Colour = [185, 28, 28]
const WHITE: Colour = [255, 255, 255]
const WEBSITE = "schoolbase.africa"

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
  const issuer = { ...DEFAULT_ISSUER, ...detail.issuer }
  const company = [issuer.name, issuer.rc_number ? `RC ${issuer.rc_number}` : null]
    .filter(Boolean)
    .join(" · ")
  const after = () =>
    (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
  const table = {
    theme: "striped" as const,
    styles: {
      fontSize: 9,
      cellPadding: { top: 2.4, bottom: 2.4, left: 2.5, right: 2.5 },
      textColor: INK,
      lineColor: RULE,
    },
    headStyles: {
      fillColor: INK,
      textColor: WHITE,
      fontStyle: "bold" as const,
      fontSize: 8.5,
    },
    alternateRowStyles: { fillColor: PANEL },
    rowPageBreak: "avoid" as const,
    margin: { left: LEFT, right: 210 - RIGHT, top: 20, bottom: 24 },
  }
  /** Start a block at y, or on a new page when less than `need` mm is left. */
  const room = (y: number, need: number) => {
    if (y + need <= 268) return y
    pdf.addPage()
    return 20
  }
  const heading = (text: string, y: number) => {
    y = room(y, 22)
    pdf
      .setFont("helvetica", "bold")
      .setFontSize(10.5)
      .setTextColor(...INK)
      .text(text, LEFT, y)
    return y + 3
  }
  /** Label and value pairs on the right; `strong` rows are the headline figure. */
  const figures = (rows: Array<[string, string, boolean?]>, y: number) => {
    autoTable(pdf, {
      startY: room(y, rows.length * 7 + 4),
      theme: "plain",
      body: rows.map(([label, value, strong]) => {
        const styles = strong
          ? {
              fontStyle: "bold" as const,
              fillColor: BRAND_TINT,
              textColor: BRAND,
              fontSize: 10.5,
            }
          : {}
        return [
          { content: label, styles },
          { content: value, styles: { ...styles, halign: "right" as const } },
        ]
      }),
      styles: { fontSize: 9.5, cellPadding: 2, textColor: INK },
      margin: { left: 112, right: 210 - RIGHT },
    })
    return after()
  }
  const paragraph = (text: string, y: number) => {
    const lines = pdf.splitTextToSize(text, WIDTH) as string[]
    y = room(y, lines.length * 4.5 + 2)
    pdf
      .setFont("helvetica", "normal")
      .setFontSize(9)
      .setTextColor(...INK)
      .text(lines, LEFT, y)
    return y + lines.length * 4.5
  }

  // Brand bar and logo: four rounded squares around a dot, as in the app.
  pdf.setFillColor(...BRAND).rect(0, 0, 210, 3.5, "F")
  const mark = (x: number, y: number, size: number) => {
    const k = size / 140
    pdf.setFillColor(...BRAND)
    for (const [sx, sy] of [
      [24, 24],
      [80, 24],
      [24, 80],
      [80, 80],
    ])
      pdf.roundedRect(x + sx * k, y + sy * k, 36 * k, 36 * k, 6 * k, 6 * k, "F")
    pdf.circle(x + 70 * k, y + 70 * k, 8 * k, "F")
  }
  mark(LEFT - 2.7, 11, 17)
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(18)
    .setTextColor(...INK)
    .text("SchoolBase", LEFT + 15.5, 22.3)

  // Seller details under the logo.
  let y = 33
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(9)
    .setTextColor(...INK)
    .text(issuer.name, LEFT, y)
  y += 4.4
  pdf
    .setFont("helvetica", "normal")
    .setFontSize(8.5)
    .setTextColor(...MUTED)
  for (const text of [
    issuer.rc_number ? `RC ${issuer.rc_number}` : null,
    issuer.address,
    [issuer.email, issuer.phone].filter(Boolean).join(" · ") || null,
    [
      issuer.tin ? `TIN ${issuer.tin}` : null,
      issuer.vat_number ? `VAT no. ${issuer.vat_number}` : null,
    ]
      .filter(Boolean)
      .join(" · ") || null,
  ]) {
    if (!text) continue
    const wrapped = pdf.splitTextToSize(text, 92) as string[]
    pdf.text(wrapped, LEFT, y)
    y += wrapped.length * 4
  }

  // Document title, number and dates on the right.
  const title =
    kind === "invoice" ? "INVOICE" : kind === "statement" ? "STATEMENT" : "RECEIPT"
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(24)
    .setTextColor(...BRAND)
    .text(title, RIGHT, 22.5, { align: "right" })
  const meta: Array<[string, string]> =
    kind === "invoice"
      ? [
          ["Invoice no.", invoice.number],
          ["Issue date", day(invoice.issued_at)],
          ["Due date", day(invoice.due_on)],
        ]
      : kind === "statement"
        ? [
            ["Invoice no.", invoice.number],
            ["Statement date", day(new Date().toISOString())],
          ]
        : [
            ["Receipt no.", receipt!.reference],
            ["Date received", day(receipt!.paid_at)],
            ["Invoice no.", invoice.number],
          ]
  let metaY = 31
  for (const [label, value] of meta) {
    pdf
      .setFont("helvetica", "normal")
      .setFontSize(8.5)
      .setTextColor(...MUTED)
      .text(label, 146, metaY, { align: "right" })
    pdf
      .setFont("helvetica", "bold")
      .setFontSize(9)
      .setTextColor(...INK)
    // Long references are shortened to fit beside their label; tables show them whole.
    let shown = value
    while (shown.length > 4 && pdf.getTextWidth(shown) > 44)
      shown = `${shown.slice(0, -4)}...`
    pdf.text(shown, RIGHT, metaY, { align: "right" })
    metaY += 5
  }

  // Status as a coloured pill, so paid, late or cancelled reads at a glance.
  const pill =
    kind === "receipt"
      ? { text: "PAID", colour: GREEN }
      : invoice.status === "void"
        ? { text: "CANCELLED", colour: MUTED }
        : invoice.status === "paid"
          ? { text: "PAID", colour: GREEN }
          : invoice.status === "overdue"
            ? { text: "OVERDUE", colour: RED }
            : { text: "DUE", colour: AMBER }
  pdf.setFont("helvetica", "bold").setFontSize(8)
  const pillWidth = pdf.getTextWidth(pill.text) + 7
  pdf
    .setFillColor(...pill.colour)
    .roundedRect(RIGHT - pillWidth, metaY - 2, pillWidth, 6, 3, 3, "F")
  pdf.setTextColor(...WHITE).text(pill.text, RIGHT - pillWidth / 2, metaY + 2.1, {
    align: "center",
  })

  y = Math.max(y, metaY + 4) + 5
  pdf
    .setDrawColor(...RULE)
    .setLineWidth(0.3)
    .line(LEFT, y, RIGHT, y)
  y += 6

  // Who it is for, and the headline figure in a panel beside it.
  const entries = ledger(detail)
  const refundDue = awaitingRefund(detail)
  const givenBack = refunded(detail)
  const total = adjustedTotal(invoice)
  const vat = adjustedVat(detail)
  const closing = entries.length ? entries[entries.length - 1].balance_kobo : 0
  const what =
    invoice.period_starts_on && invoice.period_ends_on
      ? `SchoolBase subscription, ${invoice.period_label} (${day(invoice.period_starts_on)} to ${day(invoice.period_ends_on)})`
      : invoice.period_label
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(8)
    .setTextColor(...MUTED)
    .text(kind === "receipt" ? "RECEIVED FROM" : "BILLED TO", LEFT, y + 3)
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(12)
    .setTextColor(...INK)
  const schoolLines = (pdf.splitTextToSize(school, 100) as string[]).slice(0, 2)
  pdf.text(schoolLines, LEFT, y + 9)
  const whatY = y + 9 + schoolLines.length * 5 + 0.5
  pdf
    .setFont("helvetica", "normal")
    .setFontSize(9)
    .setTextColor(...MUTED)
  const whatLines = (pdf.splitTextToSize(what, 100) as string[]).slice(0, 3)
  pdf.text(whatLines, LEFT, whatY)

  const headline: [string, number] =
    kind === "receipt"
      ? ["AMOUNT RECEIVED", receipt!.amount_kobo]
      : invoice.status === "void"
        ? ["CANCELLED", 0]
        : closing < 0
          ? ["IN CREDIT", -closing]
          : ["BALANCE DUE", Math.max(closing, 0)]
  pdf.setFillColor(...PANEL).setDrawColor(...RULE)
  pdf.roundedRect(122, y - 1, RIGHT - 122, 22, 2, 2, "FD")
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(8)
    .setTextColor(...MUTED)
    .text(headline[0], RIGHT - 5, y + 5, { align: "right" })
  pdf
    .setFont("helvetica", "bold")
    .setFontSize(16)
    .setTextColor(...(kind === "receipt" ? GREEN : INK))
    .text(ngn(headline[1]), RIGHT - 5, y + 13, { align: "right" })
  if (kind === "invoice" && invoice.status !== "void" && closing > 0)
    pdf
      .setFont("helvetica", "normal")
      .setFontSize(8)
      .setTextColor(...MUTED)
      .text(`Due by ${day(invoice.due_on)}`, RIGHT - 5, y + 18, { align: "right" })
  y = Math.max(y + 26, whatY + whatLines.length * 4 + 4)

  const items = invoiceItems(detail)
  const itemTable = (startY: number, withVat: boolean) => {
    autoTable(pdf, {
      ...table,
      startY,
      head: [
        withVat
          ? ["#", "Description", "Excl. VAT", "VAT", "Amount"]
          : ["#", "Description", "Amount"],
      ],
      body: items.map((item, index) => {
        const description = item.at
          ? `${item.description} (added ${day(item.at)})`
          : item.description
        return withVat
          ? [
              String(index + 1),
              description,
              item.excl_vat_kobo === null ? "-" : signed(item.excl_vat_kobo),
              item.vat_kobo === null ? "-" : signed(item.vat_kobo),
              signed(item.amount_kobo),
            ]
          : [String(index + 1), description, signed(item.amount_kobo)]
      }),
      columnStyles: withVat
        ? {
            0: { cellWidth: 9, textColor: MUTED },
            2: { halign: "right", cellWidth: 28 },
            3: { halign: "right", cellWidth: 24 },
            4: { halign: "right", cellWidth: 30, fontStyle: "bold" },
          }
        : {
            0: { cellWidth: 9, textColor: MUTED },
            2: { halign: "right", cellWidth: 34, fontStyle: "bold" },
          },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index >= 2)
          data.cell.styles.halign = "right"
      },
    })
    return after()
  }

  if (kind === "invoice") {
    y = itemTable(y, true) + 4
    const rows: Array<[string, string, boolean?]> = []
    if (vat !== null) {
      rows.push(["Subtotal (excl. VAT)", ngn(total - vat)])
      rows.push([vatLabel(invoice), ngn(vat)])
    }
    rows.push(["Total (VAT included)", ngn(total)])
    rows.push(["Paid", invoice.paid_kobo ? `-${ngn(invoice.paid_kobo)}` : ngn(0)])
    if (givenBack) rows.push(["Refunded to the school", ngn(givenBack)])
    if (invoice.status === "void")
      rows.push(["Cancelled", invoice.void_reason ?? "", true])
    else if (closing < 0) rows.push(["In credit", ngn(-closing), true])
    else rows.push(["Balance due", ngn(invoice.outstanding_kobo), true])
    y = figures(rows, y) + 8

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
        columnStyles: {
          0: { cellWidth: 26 },
          1: { cellWidth: 36 },
          3: { halign: "right", cellWidth: 30 },
        },
        didParseCell: (data) => {
          if (data.section === "head" && data.column.index === 3)
            data.cell.styles.halign = "right"
        },
      })
      y = after() + 8
    }
    if (refundDue)
      y =
        paragraph(
          `${ngn(refundDue)} paid beyond this invoice is awaiting refund to the school.`,
          y
        ) + 4
    if (invoice.status !== "void" && closing > 0) {
      y = heading("How to pay", y)
      paragraph(
        `Pay online from Subscription in your SchoolBase portal, or by bank transfer to ${issuer.name}. Please use ${invoice.number} as the payment reference.`,
        y + 2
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
        0: { cellWidth: 26 },
        2: { halign: "right" },
        3: { halign: "right" },
        4: { halign: "right", cellWidth: 32 },
      },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index >= 2)
          data.cell.styles.halign = "right"
      },
    })
    y = after() + 4
    const rows: Array<[string, string, boolean?]> = [
      ["Total (VAT included)", ngn(total)],
      ...(vat !== null ? [[vatLabel(invoice), ngn(vat)] as [string, string]] : []),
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
    y = heading("Payment details", y)
    autoTable(pdf, {
      ...table,
      startY: y,
      head: [["Date received", "Method", "Reference", "Amount"]],
      body: [
        [
          day(receipt.paid_at),
          paymentMethod(receipt),
          receipt.reference,
          amount(receipt.amount_kobo),
        ],
      ],
      columnStyles: {
        0: { cellWidth: 28 },
        1: { cellWidth: 36 },
        3: { halign: "right", cellWidth: 30 },
      },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index === 3)
          data.cell.styles.halign = "right"
      },
    })
    y = heading(`What invoice ${invoice.number} covers`, after() + 8)
    y = itemTable(y, false) + 4
    const balance = balanceAfter(detail, receipt.id)
    const rows: Array<[string, string, boolean?]> = [
      ["Invoice total (VAT included)", ngn(total)],
      ["This payment", ngn(receipt.amount_kobo), true],
    ]
    if (balance !== null)
      rows.push([
        balance < 0 ? "In credit after this payment" : "Balance after this payment",
        ngn(Math.abs(balance)),
      ])
    const excess = detail.overpayments.find((item) => item.receipt_id === receipt.id)
    if (excess) rows.push(["Beyond what was owed", excessNote(excess, ngn, day)])
    y = figures(rows, y) + 8
    paragraph(
      `Thank you for your payment. This receipt confirms that ${issuer.name} received the amount above.`,
      y
    )
  }

  // Footer on every page: company, registration and page number.
  const pages = pdf.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page)
    pdf
      .setDrawColor(...RULE)
      .setLineWidth(0.3)
      .line(LEFT, 280, RIGHT, 280)
    pdf
      .setFont("helvetica", "bold")
      .setFontSize(7.5)
      .setTextColor(...INK)
      .text(`${company} · ${WEBSITE}`, LEFT, 284.5)
    pdf
      .setFont("helvetica", "normal")
      .setTextColor(...MUTED)
      .text(
        `Amounts in Nigerian naira (NGN), VAT included. Generated ${day(new Date().toISOString())}.`,
        LEFT,
        288.5
      )
    pdf.text(`Page ${page} of ${pages}`, RIGHT, 288.5, { align: "right" })
  }

  const safe = (value: string) => value.replace(/[^a-zA-Z0-9-]/g, "-")
  pdf.save(
    `SchoolBase-${kind}-${safe(invoice.number)}${receipt ? `-${safe(receipt.reference).slice(0, 40)}` : ""}.pdf`
  )
}

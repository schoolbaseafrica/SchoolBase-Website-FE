// SchoolBase subscription documents: the invoice (every item, charge and
// credit), the statement of account (a running balance), and a receipt for
// each payment. The same file is used by the school app and the platform
// console; the money logic is in subscription-ledger.ts.
import {
  adjustedTotal,
  adjustedVat,
  awaitingRefund,
  invoiceItems,
  issuerOf,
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
const FONT = "NotoSans"

/** 1500000 -> "15,000.00". */
const amount = (kobo: number) =>
  (kobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
const ngn = (kobo: number) => `₦${amount(kobo)}`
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
  kind: Kind
) {
  const [{ jsPDF }, { autoTable }, fonts] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    import("./pdf-fonts"),
  ])
  const pdf = new jsPDF({ unit: "mm", format: "a4" })
  // Noto Sans has the naira sign; the PDF built-in fonts do not.
  pdf.addFileToVFS("NotoSans-Regular.ttf", fonts.NOTO_SANS_REGULAR)
  pdf.addFont("NotoSans-Regular.ttf", FONT, "normal")
  pdf.addFileToVFS("NotoSans-Bold.ttf", fonts.NOTO_SANS_BOLD)
  pdf.addFont("NotoSans-Bold.ttf", FONT, "bold")
  pdf.setFont(FONT, "normal")
  const { invoice } = detail
  if (kind === "receipt" && !detail.receipts.length)
    throw new Error("No payment has been received on this invoice yet")
  const school = invoice.school_name ?? "Your school"
  const issuer = issuerOf(detail)
  const company = [issuer.name, issuer.rc_number ? `RC ${issuer.rc_number}` : null]
    .filter(Boolean)
    .join(" · ")
  const after = () =>
    (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
  const table = {
    theme: "striped" as const,
    styles: {
      font: FONT,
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
      .setFont(FONT, "bold")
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
      styles: { font: FONT, fontSize: 9.5, cellPadding: 2, textColor: INK },
      margin: { left: 112, right: 210 - RIGHT },
    })
    return after()
  }
  const paragraph = (text: string, y: number) => {
    const lines = pdf.splitTextToSize(text, WIDTH) as string[]
    y = room(y, lines.length * 4.5 + 2)
    pdf
      .setFont(FONT, "normal")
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
    .setFont(FONT, "bold")
    .setFontSize(18)
    .setTextColor(...INK)
    .text("SchoolBase", LEFT + 15.5, 22.3)

  // Seller details under the logo.
  let y = 33
  pdf
    .setFont(FONT, "bold")
    .setFontSize(9)
    .setTextColor(...INK)
    .text(issuer.name, LEFT, y)
  y += 4.4
  pdf
    .setFont(FONT, "normal")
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

  const entries = ledger(detail)
  const refundDue = awaitingRefund(detail)
  const givenBack = refunded(detail)
  const total = adjustedTotal(invoice)
  const vat = adjustedVat(detail)
  const closing = entries.length ? entries[entries.length - 1].balance_kobo : 0
  const lastPaid = detail.receipts.reduce(
    (latest, item) => (item.paid_at > latest ? item.paid_at : latest),
    ""
  )
  const paidInFull = invoice.status === "paid" || closing <= 0
  const what =
    invoice.period_starts_on && invoice.period_ends_on
      ? `SchoolBase subscription, ${invoice.period_label} (${day(invoice.period_starts_on)} to ${day(invoice.period_ends_on)})`
      : invoice.period_label

  // Document title, number and dates on the right. The statement is set in
  // ink, without a status, so it never reads as another invoice.
  const title =
    kind === "invoice" ? "INVOICE" : kind === "receipt" ? "RECEIPT" : "STATEMENT"
  pdf
    .setFont(FONT, "bold")
    .setFontSize(24)
    .setTextColor(...(kind === "statement" ? INK : BRAND))
    .text(title, RIGHT, 22.5, { align: "right" })
  if (kind === "statement")
    pdf
      .setFont(FONT, "normal")
      .setFontSize(9)
      .setTextColor(...MUTED)
      .text("OF ACCOUNT", RIGHT, 27.5, { align: "right" })
  const meta: Array<[string, string]> =
    kind === "invoice"
      ? [
          ["Invoice no.", invoice.number],
          ["Issue date", day(invoice.issued_at)],
          ["Due date", day(invoice.due_on)],
        ]
      : kind === "receipt"
        ? [
            ["Receipt no.", `RCT-${invoice.number}`],
            ["Invoice no.", invoice.number],
            ["Last payment", day(lastPaid)],
          ]
        : [
            ["Invoice no.", invoice.number],
            ["From", day(invoice.issued_at)],
            ["To", day(new Date().toISOString())],
          ]
  let metaY = kind === "statement" ? 34 : 31
  for (const [label, value] of meta) {
    pdf
      .setFont(FONT, "normal")
      .setFontSize(8.5)
      .setTextColor(...MUTED)
      .text(label, 146, metaY, { align: "right" })
    pdf
      .setFont(FONT, "bold")
      .setFontSize(9)
      .setTextColor(...INK)
    // Long values are shortened to fit beside their label.
    let shown = value
    while (shown.length > 4 && pdf.getTextWidth(shown) > 44)
      shown = `${shown.slice(0, -4)}...`
    pdf.text(shown, RIGHT, metaY, { align: "right" })
    metaY += 5
  }

  // Status as a coloured pill on the invoice and receipt.
  const pill =
    kind === "statement"
      ? null
      : kind === "receipt"
        ? paidInFull
          ? { text: "PAID IN FULL", colour: GREEN }
          : { text: "PART PAYMENT", colour: AMBER }
        : invoice.status === "void"
          ? { text: "CANCELLED", colour: MUTED }
          : invoice.status === "paid"
            ? { text: "PAID", colour: GREEN }
            : invoice.status === "overdue"
              ? { text: "OVERDUE", colour: RED }
              : { text: "DUE", colour: AMBER }
  if (pill) {
    pdf.setFont(FONT, "bold").setFontSize(8)
    const pillWidth = pdf.getTextWidth(pill.text) + 7
    pdf
      .setFillColor(...pill.colour)
      .roundedRect(RIGHT - pillWidth, metaY - 2, pillWidth, 6, 3, 3, "F")
    pdf.setTextColor(...WHITE).text(pill.text, RIGHT - pillWidth / 2, metaY + 2.1, {
      align: "center",
    })
    metaY += 4
  }

  y = Math.max(y, metaY) + 5
  pdf
    .setDrawColor(...RULE)
    .setLineWidth(0.3)
    .line(LEFT, y, RIGHT, y)
  y += 6

  // Who it is for.
  const forLabel =
    kind === "receipt" ? "RECEIVED FROM" : kind === "statement" ? "ACCOUNT" : "BILLED TO"
  pdf
    .setFont(FONT, "bold")
    .setFontSize(8)
    .setTextColor(...MUTED)
    .text(forLabel, LEFT, y + 3)
  pdf
    .setFont(FONT, "bold")
    .setFontSize(12)
    .setTextColor(...INK)
  const schoolLines = (pdf.splitTextToSize(school, 100) as string[]).slice(0, 2)
  pdf.text(schoolLines, LEFT, y + 9)
  const whatY = y + 9 + schoolLines.length * 5 + 0.5
  pdf
    .setFont(FONT, "normal")
    .setFontSize(9)
    .setTextColor(...MUTED)
  const whatLines = (
    pdf.splitTextToSize(
      kind === "statement" ? `Invoice ${invoice.number}: ${what}` : what,
      kind === "statement" ? WIDTH : 100
    ) as string[]
  ).slice(0, 3)
  pdf.text(whatLines, LEFT, whatY)
  const textEnd = whatY + whatLines.length * 4 + 4

  if (kind === "statement") {
    // Three summary boxes across the page instead of a "balance due" panel.
    y = textEnd + 2
    const charged = entries.reduce((sum, entry) => sum + entry.debit_kobo, 0)
    const settled = entries.reduce((sum, entry) => sum + entry.credit_kobo, 0)
    const boxes: Array<[string, string]> = [
      ["CHARGED", ngn(charged)],
      ["PAID AND CREDITED", ngn(settled)],
      [
        closing < 0 ? "CLOSING BALANCE (IN CREDIT)" : "CLOSING BALANCE",
        ngn(Math.abs(closing)),
      ],
    ]
    const gap = 4
    const boxWidth = (WIDTH - gap * 2) / 3
    boxes.forEach(([label, value], index) => {
      const x = LEFT + index * (boxWidth + gap)
      const last = index === boxes.length - 1
      pdf.setDrawColor(...(last ? INK : RULE)).setFillColor(...(last ? INK : WHITE))
      pdf.roundedRect(x, y, boxWidth, 18, 1.5, 1.5, last ? "FD" : "D")
      pdf
        .setFont(FONT, "bold")
        .setFontSize(7.5)
        .setTextColor(...(last ? WHITE : MUTED))
        .text(label, x + 4, y + 6)
      pdf
        .setFont(FONT, "bold")
        .setFontSize(12)
        .setTextColor(...(last ? WHITE : INK))
        .text(value, x + 4, y + 13.5)
    })
    y += 26
  } else {
    // The headline figure in a panel beside the school.
    const headline: [string, number] =
      kind === "receipt"
        ? ["TOTAL RECEIVED", invoice.paid_kobo]
        : invoice.status === "void"
          ? ["CANCELLED", 0]
          : closing < 0
            ? ["IN CREDIT", -closing]
            : ["BALANCE DUE", Math.max(closing, 0)]
    pdf.setFillColor(...PANEL).setDrawColor(...RULE)
    pdf.roundedRect(122, y - 1, RIGHT - 122, 22, 2, 2, "FD")
    pdf
      .setFont(FONT, "bold")
      .setFontSize(8)
      .setTextColor(...MUTED)
      .text(headline[0], RIGHT - 5, y + 5, { align: "right" })
    pdf
      .setFont(FONT, "bold")
      .setFontSize(16)
      .setTextColor(...(kind === "receipt" ? GREEN : INK))
      .text(ngn(headline[1]), RIGHT - 5, y + 13, { align: "right" })
    const under =
      kind === "invoice" && invoice.status !== "void" && closing > 0
        ? `Due by ${day(invoice.due_on)}`
        : kind === "receipt" && !paidInFull
          ? `${ngn(Math.max(closing, 0))} still to pay`
          : null
    if (under)
      pdf
        .setFont(FONT, "normal")
        .setFontSize(8)
        .setTextColor(...MUTED)
        .text(under, RIGHT - 5, y + 18, { align: "right" })
    y = Math.max(y + 26, textEnd)
  }

  const items = invoiceItems(detail)
  const itemTable = (startY: number) => {
    autoTable(pdf, {
      ...table,
      startY,
      head: [["#", "Description", "Excl. VAT", "VAT", "Amount"]],
      body: items.map((item, index) => [
        String(index + 1),
        item.at ? `${item.description} (added ${day(item.at)})` : item.description,
        item.excl_vat_kobo === null ? "-" : signed(item.excl_vat_kobo),
        item.vat_kobo === null ? "-" : signed(item.vat_kobo),
        signed(item.amount_kobo),
      ]),
      columnStyles: {
        0: { cellWidth: 9, textColor: MUTED },
        2: { halign: "right", cellWidth: 28 },
        3: { halign: "right", cellWidth: 24 },
        4: { halign: "right", cellWidth: 30, fontStyle: "bold" },
      },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index >= 2)
          data.cell.styles.halign = "right"
      },
    })
    return after()
  }
  const paymentsTable = (startY: number) => {
    autoTable(pdf, {
      ...table,
      startY,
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
    return after()
  }
  const totals = (received: string) => {
    const rows: Array<[string, string, boolean?]> = []
    if (vat !== null) {
      rows.push(["Subtotal (excl. VAT)", ngn(total - vat)])
      rows.push([vatLabel(invoice), ngn(vat)])
    }
    rows.push(["Total (VAT included)", ngn(total)])
    rows.push([received, invoice.paid_kobo ? `-${ngn(invoice.paid_kobo)}` : ngn(0)])
    if (givenBack) rows.push(["Refunded to the school", ngn(givenBack)])
    if (invoice.status === "void")
      rows.push(["Cancelled", invoice.void_reason ?? "", true])
    else if (closing < 0) rows.push(["In credit", ngn(-closing), true])
    else rows.push(["Balance due", ngn(Math.max(closing, 0)), true])
    return rows
  }

  if (kind === "invoice") {
    y = figures(totals("Paid"), itemTable(y) + 4) + 8
    if (detail.receipts.length) y = paymentsTable(heading("Payments received", y)) + 8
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
  } else if (kind === "receipt") {
    y = itemTable(heading(paidInFull ? "Items paid for" : "Items on this invoice", y)) + 8
    y = paymentsTable(heading("Payments received", y)) + 4
    y = figures(totals("Received"), y) + 8
    if (refundDue)
      y =
        paragraph(
          `${ngn(refundDue)} paid beyond this invoice is awaiting refund to the school.`,
          y
        ) + 4
    paragraph(
      paidInFull
        ? `Thank you. ${issuer.name} confirms that invoice ${invoice.number} has been paid in full.`
        : `Thank you. ${issuer.name} confirms receipt of the payments above towards invoice ${invoice.number}; ${ngn(Math.max(closing, 0))} remains to be paid.`,
      y
    )
  } else {
    // Statement: every entry with a running balance, opening and closing lines.
    autoTable(pdf, {
      ...table,
      theme: "grid",
      startY: y,
      headStyles: {
        fillColor: PANEL,
        textColor: INK,
        fontStyle: "bold",
        fontSize: 8.5,
        lineColor: RULE,
        lineWidth: 0.2,
      },
      styles: { ...table.styles, lineWidth: 0.2 },
      alternateRowStyles: {},
      head: [["Date", "Details", "Charged", "Paid or credited", "Balance"]],
      body: [
        ["", "Opening balance", "", "", amount(0)],
        ...entries.map((entry) => [
          day(entry.at),
          entry.description,
          entry.debit_kobo ? amount(entry.debit_kobo) : "",
          entry.credit_kobo ? amount(entry.credit_kobo) : "",
          balanceText(entry.balance_kobo),
        ]),
        ["", "Closing balance", "", "", balanceText(closing)],
      ],
      columnStyles: {
        0: { cellWidth: 26 },
        2: { halign: "right", cellWidth: 28 },
        3: { halign: "right", cellWidth: 30 },
        4: { halign: "right", cellWidth: 32 },
      },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index >= 2)
          data.cell.styles.halign = "right"
        const edge = data.row.index === 0 || data.row.index === entries.length + 1
        if (data.section === "body" && edge) {
          data.cell.styles.fontStyle = "bold"
          data.cell.styles.fillColor = PANEL
        }
      },
    })
    y = after() + 8
    if (refundDue)
      y =
        paragraph(
          `${ngn(refundDue)} paid beyond this invoice is awaiting refund to the school.`,
          y
        ) + 4
    paragraph(
      `This statement lists every entry on invoice ${invoice.number} from ${day(invoice.issued_at)} to ${day(new Date().toISOString())}. The invoice lists its items; each payment is shown on the receipt.`,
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
      .setFont(FONT, "bold")
      .setFontSize(7.5)
      .setTextColor(...INK)
      .text(`${company} · ${WEBSITE}`, LEFT, 284.5)
    pdf
      .setFont(FONT, "normal")
      .setTextColor(...MUTED)
      .text(
        `Amounts in Nigerian naira (₦), VAT included. Generated ${day(new Date().toISOString())}.`,
        LEFT,
        288.5
      )
    pdf.text(`Page ${page} of ${pages}`, RIGHT, 288.5, { align: "right" })
  }

  const safe = (value: string) => value.replace(/[^a-zA-Z0-9-]/g, "-")
  pdf.save(`SchoolBase-${kind}-${safe(invoice.number)}.pdf`)
}

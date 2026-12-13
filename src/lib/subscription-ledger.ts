// The SchoolBase subscription ledger for one invoice, as read on documents:
// what was billed, changed, paid and refunded, in date order with a running
// balance. No imports, so scripts/test-subscription-ledger.mjs runs it under
// Node. The same file is used by the school app and the platform console.

export type SubscriptionDetail = {
  invoice: {
    number: string
    school_name?: string
    /** service: a one-off invoice (SEO, deployment); absent from older platforms. */
    kind?: "subscription" | "service"
    /** The period's name, or a one-off invoice's title. */
    period_label: string
    /** Null on a one-off invoice, which covers no period. */
    period_starts_on: string | null
    period_ends_on: string | null
    issued_at: string
    due_on: string
    status: "open" | "overdue" | "paid" | "void"
    total_kobo: number
    vat_kobo: number
    /** The VAT rate issued at, in basis points (750 = 7.5%); absent from older platforms. */
    vat_rate_bp?: number
    charges_kobo: number
    credits_kobo: number
    paid_kobo: number
    outstanding_kobo: number
    /** From newer platforms; worked out here when absent. */
    adjusted_total_kobo?: number
    adjusted_vat_kobo?: number
    void_reason?: string | null
    voided_at?: string | null
  }
  lines: Array<{ id: string; description: string; amount_kobo: number }>
  adjustments: Array<{
    id: string
    kind: "charge" | "credit"
    amount_kobo: number
    /** VAT inside the amount; absent from older platforms. */
    vat_kobo?: number
    reason: string
    created_at: string
  }>
  receipts: Array<{
    id: string
    reference: string
    amount_kobo: number
    paid_at: string
    channel: string | null
    verified_via: string
  }>
  overpayments: Array<{
    receipt_id: string | null
    adjustment_id?: string | null
    amount_kobo: number
    /** The part later used to pay a charge instead of being refunded. */
    applied_kobo?: number
    refunded_at: string | null
  }>
  issuer?: {
    name: string
    /** Company registration (RC) number; absent from older platforms. */
    rc_number?: string | null
    address: string | null
    email: string | null
    phone: string | null
    tin: string | null
    vat_number: string | null
  }
}

export type LedgerEntry = {
  at: string
  kind: "invoice" | "charge" | "credit" | "payment" | "refund" | "void"
  description: string
  /** Adds to what the school owes. */
  debit_kobo: number
  /** Reduces what the school owes. */
  credit_kobo: number
  /** Owed after this entry; below zero means the school is in credit. */
  balance_kobo: number
  /** The receipt or adjustment this entry came from. */
  source_id: string | null
}

/** What of an overpayment is (or was) given back, after any part used for a later charge. */
const refundable = (item: SubscriptionDetail["overpayments"][number]) =>
  item.amount_kobo - (item.applied_kobo ?? 0)

const ORDER: Record<LedgerEntry["kind"], number> = {
  invoice: 0,
  charge: 1,
  credit: 2,
  payment: 3,
  refund: 4,
  void: 5,
}

const CHANNELS: Record<string, string> = {
  bank_transfer: "Bank transfer",
  cash: "Cash",
  cheque: "Cheque",
  other: "Other",
  card: "card",
  bank: "bank",
  ussd: "USSD",
  mobile_money: "mobile money",
}

/** How a payment reached SchoolBase, in words. */
export function paymentMethod(receipt: SubscriptionDetail["receipts"][number]): string {
  const channel = receipt.channel
    ? (CHANNELS[receipt.channel] ?? receipt.channel.replaceAll("_", " "))
    : null
  if (receipt.verified_via === "manual") return channel ?? "Other"
  return channel ? `Paystack (${channel})` : "Paystack"
}

export function adjustedTotal(invoice: SubscriptionDetail["invoice"]): number {
  return (
    invoice.adjusted_total_kobo ??
    invoice.total_kobo + invoice.charges_kobo - invoice.credits_kobo
  )
}

/** VAT inside the adjusted total, or null when the platform did not give VAT per adjustment. */
export function adjustedVat(detail: SubscriptionDetail): number | null {
  if (detail.invoice.adjusted_vat_kobo !== undefined)
    return detail.invoice.adjusted_vat_kobo
  if (detail.adjustments.some((item) => item.vat_kobo === undefined))
    return detail.adjustments.length ? null : detail.invoice.vat_kobo
  return detail.adjustments.reduce(
    (sum, item) => sum + (item.kind === "credit" ? -1 : 1) * (item.vat_kobo ?? 0),
    detail.invoice.vat_kobo
  )
}

/** Every entry in date order, with the balance after each. */
export function ledger(detail: SubscriptionDetail): LedgerEntry[] {
  const { invoice } = detail
  const raw: Omit<LedgerEntry, "balance_kobo">[] = [
    {
      at: invoice.issued_at,
      kind: "invoice",
      description: `Invoice ${invoice.number} issued: ${invoice.period_label}`,
      debit_kobo: invoice.total_kobo,
      credit_kobo: 0,
      source_id: null,
    },
  ]
  for (const item of detail.adjustments) {
    raw.push({
      at: item.created_at,
      kind: item.kind,
      description: `${item.kind === "charge" ? "Charge" : "Credit"}: ${item.reason}`,
      debit_kobo: item.kind === "charge" ? item.amount_kobo : 0,
      credit_kobo: item.kind === "credit" ? item.amount_kobo : 0,
      source_id: item.id,
    })
  }
  for (const item of detail.receipts) {
    raw.push({
      at: item.paid_at,
      kind: "payment",
      description: `Payment received, ${paymentMethod(item)}, ref ${item.reference}`,
      debit_kobo: 0,
      credit_kobo: item.amount_kobo,
      source_id: item.id,
    })
  }
  for (const item of detail.overpayments) {
    if (!item.refunded_at || refundable(item) <= 0) continue
    raw.push({
      at: item.refunded_at,
      kind: "refund",
      description: "Refund of money paid beyond the invoice",
      debit_kobo: refundable(item),
      credit_kobo: 0,
      source_id: item.receipt_id ?? item.adjustment_id ?? null,
    })
  }
  // The invoice opens the account, even when money arrived before it was issued.
  raw.sort(
    (a, b) =>
      Number(b.kind === "invoice") - Number(a.kind === "invoice") ||
      Date.parse(a.at) - Date.parse(b.at) ||
      ORDER[a.kind] - ORDER[b.kind]
  )
  let balance = 0
  const entries = raw.map((entry) => {
    balance += entry.debit_kobo - entry.credit_kobo
    return { ...entry, balance_kobo: balance }
  })
  // A cancelled invoice is owed no longer; only what is still owed is written off.
  if (invoice.status === "void" && balance > 0) {
    entries.push({
      at: invoice.voided_at ?? entries[entries.length - 1].at,
      kind: "void",
      description: `Invoice cancelled${invoice.void_reason ? `: ${invoice.void_reason}` : ""}`,
      debit_kobo: 0,
      credit_kobo: balance,
      balance_kobo: 0,
      source_id: null,
    })
  }
  return entries
}

/** What the school owed on this invoice straight after a payment. */
export function balanceAfter(
  detail: SubscriptionDetail,
  receiptId: string
): number | null {
  const entry = ledger(detail).find(
    (item) => item.kind === "payment" && item.source_id === receiptId
  )
  return entry ? entry.balance_kobo : null
}

/**
 * How a receipt's excess (beyond what was owed) stands now: the part later
 * used to pay a charge, and the rest, either refunded or awaiting refund.
 */
export function excessNote(
  item: SubscriptionDetail["overpayments"][number],
  format: (kobo: number) => string,
  day: (iso: string) => string
): string {
  const applied = Math.min(Math.max(item.applied_kobo ?? 0, 0), item.amount_kobo)
  const rest = item.amount_kobo - applied
  const parts: string[] = []
  if (applied > 0) parts.push(`${format(applied)} used for a later charge`)
  if (rest > 0)
    parts.push(
      item.refunded_at
        ? `${format(rest)} refunded ${day(item.refunded_at)}`
        : `${format(rest)} awaiting refund`
    )
  const total = format(item.amount_kobo)
  return parts.length ? `${total} (${parts.join("; ")})` : total
}

/** Money owed back to the school that has not been refunded yet. */
export function awaitingRefund(detail: SubscriptionDetail): number {
  return detail.overpayments
    .filter((item) => !item.refunded_at)
    .reduce((sum, item) => sum + refundable(item), 0)
}

/** Money given back to the school. */
export function refunded(detail: SubscriptionDetail): number {
  return detail.overpayments
    .filter((item) => item.refunded_at)
    .reduce((sum, item) => sum + refundable(item), 0)
}

/**
 * The invoice's VAT shared across its lines in proportion to their amounts,
 * adding up exactly to the invoice's VAT. Each line takes its share rounded
 * down, and the kobo left over go one each to the lines with the largest
 * remainders, so no line's VAT is negative or above its amount.
 */
export function lineVat(detail: Pick<SubscriptionDetail, "lines" | "invoice">): number[] {
  const { lines, invoice } = detail
  const total = lines.reduce((sum, line) => sum + line.amount_kobo, 0)
  if (total <= 0) return lines.map((_, index) => (index === 0 ? invoice.vat_kobo : 0))
  // Whole numbers throughout (BigInt: VAT × amount can pass 2^53 kobo).
  const shares = lines.map((line) => {
    const exact = BigInt(invoice.vat_kobo) * BigInt(line.amount_kobo)
    return { share: Number(exact / BigInt(total)), rest: exact % BigInt(total) }
  })
  let left = invoice.vat_kobo - shares.reduce((sum, item) => sum + item.share, 0)
  const order = shares
    .map((item, index) => ({ index, rest: item.rest }))
    .sort((a, b) => (b.rest > a.rest ? 1 : b.rest < a.rest ? -1 : a.index - b.index))
  for (const { index } of order) {
    if (left <= 0) break
    shares[index].share += 1
    left -= 1
  }
  return shares.map((item) => item.share)
}

/** The seller when the platform sends none (older platforms). */
export const DEFAULT_ISSUER: NonNullable<SubscriptionDetail["issuer"]> = {
  name: "SchoolBase Africa Limited",
  rc_number: "9915297",
  address: null,
  email: null,
  phone: null,
  tin: null,
  vat_number: null,
}

/**
 * The seller to print. SchoolBase's RC number is filled in only for SchoolBase's
 * own name: another issuer without one is shown without an RC number.
 */
export function issuerOf(detail: Pick<SubscriptionDetail, "issuer">) {
  const issuer = detail.issuer
  if (!issuer) return DEFAULT_ISSUER
  return {
    ...issuer,
    rc_number:
      issuer.rc_number ??
      (issuer.name === DEFAULT_ISSUER.name ? DEFAULT_ISSUER.rc_number : null),
  }
}

/** "VAT (7.5%)", or "VAT" when the rate is unknown. */
export function vatLabel(invoice: SubscriptionDetail["invoice"]): string {
  const rate = invoice.vat_rate_bp
  return typeof rate === "number" ? `VAT (${rate / 100}%)` : "VAT"
}

export type InvoiceItem = {
  kind: "item" | "charge" | "credit"
  description: string
  /** Signed: a credit is negative. Null when the VAT split is unknown. */
  excl_vat_kobo: number | null
  vat_kobo: number | null
  amount_kobo: number
  /** When a charge or credit was added; absent on the items issued with the invoice. */
  at?: string
}

/** Everything billed on the invoice: the items it was issued with, then each charge or credit. */
export function invoiceItems(detail: SubscriptionDetail): InvoiceItem[] {
  const vats = lineVat(detail)
  return [
    ...detail.lines.map((line, index) => ({
      kind: "item" as const,
      description: line.description,
      excl_vat_kobo: line.amount_kobo - vats[index],
      vat_kobo: vats[index],
      amount_kobo: line.amount_kobo,
    })),
    ...detail.adjustments.map((item) => {
      const sign = item.kind === "credit" ? -1 : 1
      return {
        kind: item.kind,
        description: `${item.kind === "credit" ? "Credit" : "Charge"}: ${item.reason}`,
        excl_vat_kobo:
          item.vat_kobo === undefined ? null : sign * (item.amount_kobo - item.vat_kobo),
        vat_kobo: item.vat_kobo === undefined ? null : sign * item.vat_kobo,
        amount_kobo: sign * item.amount_kobo,
        at: item.created_at,
      }
    }),
  ]
}

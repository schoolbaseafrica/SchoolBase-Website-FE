import "server-only"
import { cookies } from "next/headers"

export const platformCookie = "sb_platform_session"

export class PlatformRequestError extends Error {
  constructor(
    public readonly status: number,
    /** The platform's own explanation, for operators (e.g. "Already set"). */
    public readonly detail: string | null = null
  ) {
    super(detail ?? `Platform request failed with status ${status}`)
  }
}

export type School = {
  id: string
  slug: string
  display_name: string
  lifecycle_state: string
  frontend_url: string
  api_url: string
  support_email: string | null
  /** The school's Coolify app ID: how its container readings are found. */
  coolify_resource_ref: string | null
  image_tag: string | null
  object_storage_allocation_bytes: string | null
  version: number
}
export type Signal = {
  status: string
  last_result: string | null
  observed_at: string | null
  source: string | null
  /** The address checked, and why it failed, when it did. */
  source_url?: string | null
  http_status?: number | null
  error_code?: string | null
}
export type SchoolStatus = {
  frontend: Signal
  backend: Signal
  deployment: {
    state: string
    image_tag: string | null
    source: string | null
    source_reference: string | null
    observed_at: string | null
  }
  runtime_image: {
    image_ref: string | null
    reported_at: string | null
    received_at: string | null
    collection_status: "current" | "stale" | "unknown"
    source: string | null
  }
  database_size: {
    database_name: string | null
    database_bytes: number | null
    reported_at: string | null
    received_at: string | null
    collection_status: "current" | "stale" | "unknown"
    source: string | null
  }
  api_usage?: {
    window_start: string | null
    window_end: string | null
    request_count: number | null
    error_5xx_count: number | null
    p95_latency_ms: number | null
    received_at: string | null
    collection_status: "current" | "stale" | "unknown"
    source: string | null
  }
  staff_activity: {
    last_staff_login_at: string | null
    last_staff_action_at: string | null
    last_received_at: string | null
    collection_status: string
  }
}
export type Metric = {
  metric: string
  value: number | null
  observed_at: string | null
  collection_status: string
}
export type MetricSource = {
  id: string
  source: string
  resource_ref: string
  revoked_at: string | null
  metrics: Metric[]
}
export type Metrics = { scope: "school" | "shared"; sources: MetricSource[] }
export type CapacityAlert = {
  id: string
  scope: "school" | "shared"
  school_slug: string | null
  school_name: string | null
  source: string
  resource_ref: string
  condition: string
  severity: "warning" | "critical"
  evidence: {
    window_minutes?: number
    latest_percent?: number
    latest_free_percent?: number
    latest_free_bytes?: number
    last_sample_at?: string | null
    age_ms?: number
    restart_delta?: number
    oom_delta?: number
  }
  opened_at: string
  updated_at: string
  acknowledged_at: string | null
}
/** One alert's notifications, as a single entry. */
export type AlertNotification = {
  alert_id: string
  condition: string
  severity: "warning" | "critical"
  scope: "school" | "shared"
  source: string
  resource_ref: string
  school_slug: string | null
  school_name: string | null
  opened_at: string
  resolved_at: string | null
  latest_kind: "opened" | "escalated" | "resolved"
  latest_at: string
  unread: boolean
}
export type Overview = {
  schools: { total: number; available: number; unavailable: number; unknown: number }
  alerts: { open: number; critical: number; unacknowledged: number; top: CapacityAlert[] }
  notifications: { unread: number; latest: AlertNotification[] }
}
export type SchoolStatusRow = {
  id: string
  slug: string
  display_name: string
  lifecycle_state: string
  backend_status: "available" | "unavailable" | "unknown"
  backend_observed_at: string | null
  frontend_status: "available" | "unavailable" | "unknown"
  last_staff_login_at: string | null
  staff_activity_status: "current" | "stale" | "unknown"
  image_ref: string | null
}
export type SchoolStatusPage = {
  items: SchoolStatusRow[]
  total: number
  page: number
  page_size: number
}
export type SchoolEntitlements = {
  /** The school's tabs, in its menu order. */
  groups: string[]
  last_fetched_at: string | null
  fetch_current: boolean
  offerings: Array<{
    key: string
    group: string
    label: string
    description: string
    enabled: boolean
    reason: string | null
    updated_at: string | null
    updated_by: string | null
  }>
  history: Array<{
    occurred_at: string
    reason: string
    actor: string | null
    before_value: { offering: string; enabled: boolean }
    after_value: { offering: string; enabled: boolean }
  }>
}
export type BillingInvoice = {
  id: string
  number: string
  school_slug: string
  school_name: string
  /** service: a one-off invoice (SEO, deployment) that never pauses features. */
  kind?: "subscription" | "service"
  /** The period's name, or a one-off invoice's title. */
  period_label: string
  total_kobo: number
  vat_kobo: number
  /** The VAT rate issued at, in basis points (750 = 7.5%). */
  vat_rate_bp?: number
  charges_kobo: number
  credits_kobo: number
  paid_kobo: number
  outstanding_kobo: number
  due_on: string
  issued_at: string
  void_reason: string | null
  status: "open" | "overdue" | "paid" | "void"
  /** Original total plus charges, less credits (VAT included). */
  adjusted_total_kobo: number
  adjusted_vat_kobo: number
  /** Paid beyond the adjusted total, net of refunds. */
  in_credit_kobo: number
  /** Paid, then refunded. */
  refunded_kobo: number
}
export type BillingInvoiceDetail = {
  invoice: BillingInvoice & {
    /** Null on a one-off invoice, which covers no period. */
    period_starts_on: string | null
    period_ends_on: string | null
    voided_at: string | null
  }
  lines: Array<{ id: string; description: string; amount_kobo: number }>
  adjustments: Array<{
    id: string
    kind: "charge" | "credit"
    amount_kobo: number
    vat_kobo: number
    reason: string
    created_at: string
    /** Operator who made it; absent on the school's copy. */
    created_by?: string | null
  }>
  receipts: Array<{
    id: string
    reference: string
    amount_kobo: number
    paid_at: string
    channel: string | null
    verified_via: "webhook" | "verify" | "manual"
    /** Operator side only. */
    note?: string | null
    recorded_by?: string | null
  }>
  overpayments: Array<{
    receipt_id: string | null
    adjustment_id: string | null
    amount_kobo: number
    /** The part used to pay a later charge instead of being refunded. */
    applied_kobo: number
    refunded_at: string | null
    refund_note: string | null
  }>
  issuer: {
    name: string
    rc_number?: string | null
    address: string | null
    email: string | null
    phone: string | null
    tin: string | null
    vat_number: string | null
  }
}
export type SchoolBilling = {
  today: string
  contract: {
    id: string
    cadence: "term" | "year"
    amount_kobo: number
    starts_on: string
  } | null
  contracts: Array<{
    id: string
    cadence: "term" | "year"
    amount_kobo: number
    starts_on: string
    ended_on: string | null
    reason: string
    created_by: string | null
  }>
  periods: Array<{
    id: string
    label: string
    starts_on: string
    ends_on: string
    free: boolean
    invoice_number: string | null
  }>
  invoices: BillingInvoice[]
  on_hold: boolean
  enforcement: Enforcement
}
/** How an overdue school's features are being paused. */
export type Enforcement = {
  mode: "automatic" | "manual"
  mode_reason: string | null
  days_overdue: number
  automatic: string[]
  paused: string[]
  overrides: Array<{
    id: string
    offering: string
    kind: "pause" | "keep_on"
    reason: string
    created_at: string
    created_by: string | null
  }>
  next_step: { after_days: number; in_days: number; offerings: string[] } | null
}
export type ScheduleStep = { after_days: number; offerings: string[] }
export type BillingInvoicePage = {
  items: BillingInvoice[]
  total: number
  counts: Record<BillingInvoice["status"], number>
  page_size: number
}

/** Naira from kobo: 15000000 -> "₦150,000.00". */
export function naira(kobo: number) {
  return `₦${(kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export type AlertEmailPreference = {
  alert_email_preference: "none" | "critical" | "all"
  email_available: boolean
}
export type MetricHistory = {
  scope: "school" | "shared"
  window_hours: number
  points: {
    collector_id: string
    metric: string
    hour_bucket: string
    sample_count: number
    value_min: number
    value_max: number
    value_avg: number
  }[]
}

function origin() {
  const raw = process.env.PLATFORM_API_ORIGIN
  if (!raw) throw new Error("Platform API is not configured")
  const url = new URL(raw)
  if (
    url.protocol !== "https:" ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  ) {
    throw new Error("Platform API origin must be HTTPS")
  }
  return url.origin
}

export async function platformRequest<T>(
  path: string,
  init: RequestInit = {},
  query: Record<string, string | undefined> = {}
): Promise<T> {
  if (!/^\/[a-zA-Z0-9/_-]+$/.test(path) || path.includes("//"))
    throw new Error("Invalid platform path")
  const token = (await cookies()).get(platformCookie)?.value
  if (!token) throw new Error("Unauthorized")
  // Filters travel as encoded query values, never as part of the path.
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value)
  const search = params.size ? `?${params}` : ""
  const response = await fetch(`${origin()}${path}${search}`, {
    ...init,
    headers: { ...init.headers, authorization: `Bearer ${token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  })
  if (response.status === 401) throw new Error("Unauthorized")
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: unknown } | null
    const detail =
      response.status < 500 && typeof body?.message === "string"
        ? body.message.slice(0, 300)
        : null
    throw new PlatformRequestError(response.status, detail)
  }
  return response.json() as Promise<T>
}

export function formatTime(value: string | null | undefined) {
  if (!value) return "Unavailable"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "Unavailable"
    : date.toLocaleString("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Lagos",
      })
}

export function formatBytes(value: number) {
  const unit =
    value >= 1024 ** 3 ? "GiB" : value >= 1024 ** 2 ? "MiB" : value >= 1024 ? "KiB" : "B"
  const divisor =
    unit === "GiB" ? 1024 ** 3 : unit === "MiB" ? 1024 ** 2 : unit === "KiB" ? 1024 : 1
  return `${(value / divisor).toLocaleString("en-NG", { maximumFractionDigits: 2 })} ${unit}`
}

export function formatMetric(metric: Metric) {
  if (metric.value === null || metric.collection_status !== "current")
    return "Unavailable"
  if (metric.metric.endsWith("_bytes")) return formatBytes(metric.value)
  if (metric.metric.includes("percent")) return `${metric.value.toFixed(1)}%`
  if (metric.metric.endsWith("_ms")) return `${metric.value.toFixed(0)} ms`
  return metric.value.toLocaleString("en-NG")
}

/** The AI assistant's model, chosen once for every school. */
export type AgentModelOption = {
  model: string
  provider: string
  label: string
  input_per_million: number
  output_per_million: number
  evaluation: {
    hard_checks: string
    soft_checks: string
    cost_of_27_runs: number
    p90_seconds: number
  }
}

export type AgentModelPage = {
  /** Whether SchoolBase's own key for each provider is set on the platform. */
  keys: { anthropic: boolean; openai: boolean }
  models: AgentModelOption[]
  efforts: string[]
  current: {
    model: string
    effort: string
    reason: string
    updated_at: string
    updated_by: string | null
  } | null
  history: Array<{
    occurred_at: string
    reason: string
    actor: string | null
    before_value: { model: string; effort: string } | null
    after_value: { model: string; effort: string }
  }>
}

/** What schools pay for the assistant: a top-up price and each school's term allowance. */
/** Each school's latest pilot numbers per kind of draft (plan §12, B). */
export type AgentPilotPage = {
  schools: Array<{
    school_slug: string
    school_name: string
    kind: string
    window_days: number
    drafts: number
    approved: number
    unchanged: number
    small_edits: number
    rejected: number
    expired: number
    save_failures: number
    median_review_seconds: number | null
    cost_usd: number
    estimated_minutes_saved: number
    verdict: "pass" | "not_yet" | "too_few"
    reported_at: string
    received_at: string
  }>
}

export type AgentAllowancePage = {
  /** Null until a platform admin sets it; until then no school can buy. */
  price: {
    price_kobo: number
    vat_rate_bp: number
    budget_usd: number
    reason: string
    updated_at: string
    updated_by: string | null
  } | null
  history: Array<{
    occurred_at: string
    reason: string
    actor: string | null
    before_value: { price_kobo: number; vat_rate_bp: number; budget_usd: number } | null
    after_value: { price_kobo: number; vat_rate_bp: number; budget_usd: number }
  }>
  /** Schools with the assistant on, and their allowance counting today. */
  schools: Array<{
    slug: string
    name: string
    allowance_usd: number
    spent_usd: number
    since: string | null
    ends_before: string | null
  }>
  grants: Array<{
    id: string
    slug: string
    school: string
    budget_usd: number
    starts_on: string
    ends_before: string
    term_label: string | null
    invoice_id: string | null
    invoice_number: string | null
    reason: string | null
    granted_by: string | null
    created_at: string
  }>
}

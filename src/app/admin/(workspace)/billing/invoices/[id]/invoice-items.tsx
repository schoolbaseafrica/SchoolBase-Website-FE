import {
  adjustedTotal,
  adjustedVat,
  invoiceItems,
  vatLabel,
  type SubscriptionDetail,
} from "@/lib/subscription-ledger"

const when = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
  })

/** Every item billed on an invoice, with its VAT, as the invoice PDF lists them. */
export function InvoiceItems({
  detail,
  naira,
}: {
  detail: SubscriptionDetail
  naira: (kobo: number) => string
}) {
  const money = (kobo: number) => (kobo < 0 ? `−${naira(-kobo)}` : naira(kobo))
  const items = invoiceItems(detail)
  const total = adjustedTotal(detail.invoice)
  const vat = adjustedVat(detail)
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[600px] text-left text-sm">
        <caption className="border-b bg-gray-50 px-3 py-2 text-left font-semibold">
          Items on this invoice
        </caption>
        <thead className="text-xs text-gray-600 uppercase">
          <tr>
            <th className="w-10 px-3 py-2">#</th>
            <th className="px-3 py-2">Description</th>
            <th className="px-3 py-2 text-right">Excl. VAT</th>
            <th className="px-3 py-2 text-right">VAT</th>
            <th className="px-3 py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} className="border-t align-top">
              <td className="px-3 py-2 text-gray-500">{index + 1}</td>
              <td className="px-3 py-2">
                {item.description}
                {item.at && (
                  <span className="block text-xs text-gray-500">
                    Added {when(item.at)}
                  </span>
                )}
              </td>
              <td className="px-3 py-2 text-right whitespace-nowrap">
                {item.excl_vat_kobo === null ? "–" : money(item.excl_vat_kobo)}
              </td>
              <td className="px-3 py-2 text-right whitespace-nowrap">
                {item.vat_kobo === null ? "–" : money(item.vat_kobo)}
              </td>
              <td className="px-3 py-2 text-right font-medium whitespace-nowrap">
                {money(item.amount_kobo)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t bg-gray-50">
          {vat !== null && (
            <>
              <tr>
                <td colSpan={4} className="px-3 pt-2 text-right text-gray-600">
                  Subtotal (excl. VAT)
                </td>
                <td className="px-3 pt-2 text-right whitespace-nowrap">
                  {money(total - vat)}
                </td>
              </tr>
              <tr>
                <td colSpan={4} className="px-3 text-right text-gray-600">
                  {vatLabel(detail.invoice)}
                </td>
                <td className="px-3 text-right whitespace-nowrap">{money(vat)}</td>
              </tr>
            </>
          )}
          <tr>
            <td colSpan={4} className="px-3 pt-1 pb-2 text-right font-semibold">
              Total (VAT included)
            </td>
            <td className="px-3 pt-1 pb-2 text-right font-semibold whitespace-nowrap">
              {money(total)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

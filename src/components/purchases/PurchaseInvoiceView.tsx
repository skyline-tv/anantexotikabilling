import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Purchase, PurchaseLineItem } from '@/types'
import { formatCurrencyDetailed, formatDate } from '@/lib/utils'

interface PurchaseInvoiceViewProps {
  purchase: Purchase
  lineItems: PurchaseLineItem[]
}

export function PurchaseInvoiceView({ purchase, lineItems }: PurchaseInvoiceViewProps) {
  const isInterState = purchase.is_inter_state ?? false

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-accent)]/30 p-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Vendor</p>
          <p className="font-medium">{purchase.vendor_name}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Invoice No.</p>
          <p className="font-medium">{purchase.reference_no ?? '—'}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Date</p>
          <p className="font-medium">{formatDate(purchase.transaction_date)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Vendor GSTIN</p>
          <p className="font-mono text-xs">{purchase.vendor_gstin ?? '—'}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>HSN</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead className="text-right">Rate</TableHead>
              <TableHead className="text-right">GST%</TableHead>
              <TableHead className="text-right">Taxable</TableHead>
              {isInterState ? (
                <TableHead className="text-right">IGST</TableHead>
              ) : (
                <>
                  <TableHead className="text-right">CGST</TableHead>
                  <TableHead className="text-right">SGST</TableHead>
                </>
              )}
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineItems.map((item) => (
              <TableRow key={item.id ?? item.line_no}>
                <TableCell>{item.line_no}</TableCell>
                <TableCell className="font-medium">{item.description}</TableCell>
                <TableCell className="font-mono text-xs">{item.hsn_code ?? '—'}</TableCell>
                <TableCell className="text-right tabular-nums">{item.qty}</TableCell>
                <TableCell>{item.unit}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrencyDetailed(item.rate)}</TableCell>
                <TableCell className="text-right tabular-nums">{item.gst_rate}%</TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrencyDetailed(item.taxable_amount)}</TableCell>
                {isInterState ? (
                  <TableCell className="text-right tabular-nums">{formatCurrencyDetailed(item.igst_amount)}</TableCell>
                ) : (
                  <>
                    <TableCell className="text-right tabular-nums">{formatCurrencyDetailed(item.cgst_amount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrencyDetailed(item.sgst_amount)}</TableCell>
                  </>
                )}
                <TableCell className="text-right font-medium tabular-nums">
                  {formatCurrencyDetailed(item.line_total)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="ml-auto max-w-sm space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-[var(--color-muted-foreground)]">Taxable Value</span>
          <span className="tabular-nums">{formatCurrencyDetailed(Number(purchase.taxable_amount))}</span>
        </div>
        {isInterState ? (
          <div className="flex justify-between">
            <span className="text-[var(--color-muted-foreground)]">IGST</span>
            <span className="tabular-nums">{formatCurrencyDetailed(Number(purchase.igst_amount))}</span>
          </div>
        ) : (
          <>
            <div className="flex justify-between">
              <span className="text-[var(--color-muted-foreground)]">CGST</span>
              <span className="tabular-nums">{formatCurrencyDetailed(Number(purchase.cgst_amount))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-muted-foreground)]">SGST</span>
              <span className="tabular-nums">{formatCurrencyDetailed(Number(purchase.sgst_amount))}</span>
            </div>
          </>
        )}
        <div className="flex justify-between border-t border-[var(--color-border)] pt-2 font-brand font-semibold text-[var(--color-gold-dark)]">
          <span>Grand Total</span>
          <span className="tabular-nums">{formatCurrencyDetailed(Number(purchase.amount))}</span>
        </div>
      </div>
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, ShoppingCart, Search, Loader2, Eye } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState } from '@/components/ui/empty-state'
import { FilterBar, FilterField } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/layout/PageHeader'
import { PurchaseForm, type PurchaseSubmitValues } from '@/components/forms/PurchaseForm'
import { PurchaseInvoiceView } from '@/components/purchases/PurchaseInvoiceView'
import { formatCurrency, formatCurrencyDetailed, formatDate } from '@/lib/utils'
import type { Purchase, PurchaseLineItem } from '@/types'
import { Navigate } from 'react-router-dom'

function purchaseFormDefaults(purchase: Purchase) {
  return {
    transaction_date: purchase.transaction_date,
    vendor_name: purchase.vendor_name,
    vendor_gstin: purchase.vendor_gstin ?? '',
    default_gst_rate: Number(purchase.gst_rate ?? 18),
    is_inter_state: purchase.is_inter_state ?? false,
    payment_method: purchase.payment_method,
    reference_no: purchase.reference_no ?? '',
    notes: purchase.notes ?? '',
    line_items: purchase.purchase_items ?? [],
  }
}

async function savePurchaseItems(purchaseId: string, items: PurchaseLineItem[]) {
  const { error: deleteError } = await supabase
    .from('purchase_items')
    .delete()
    .eq('purchase_id', purchaseId)
  if (deleteError) return deleteError

  if (items.length === 0) return null

  const rows = items.map(({ id: _id, ...item }) => ({
    purchase_id: purchaseId,
    line_no: item.line_no,
    description: item.description,
    hsn_code: item.hsn_code,
    qty: item.qty,
    unit: item.unit,
    rate: item.rate,
    gst_rate: item.gst_rate,
    taxable_amount: item.taxable_amount,
    cgst_amount: item.cgst_amount,
    sgst_amount: item.sgst_amount,
    igst_amount: item.igst_amount,
    gst_amount: item.gst_amount,
    line_total: item.line_total,
  }))

  const { error } = await supabase.from('purchase_items').insert(rows)
  return error
}

export function Purchases() {
  const { canManagePurchases, canDeleteTransactions, user } = useAuth()
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [editing, setEditing] = useState<Purchase | null>(null)
  const [viewing, setViewing] = useState<Purchase | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const loadPurchases = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('purchases')
      .select('*, purchase_items(*)')
      .order('transaction_date', { ascending: false })
      .order('line_no', { foreignTable: 'purchase_items', ascending: true })

    if (dateFrom) query = query.gte('transaction_date', dateFrom)
    if (dateTo) query = query.lte('transaction_date', dateTo)

    const { data, error } = await query
    if (error) console.error(error)
    setPurchases((data as Purchase[]) ?? [])
    setLoading(false)
  }, [dateFrom, dateTo])

  useEffect(() => { loadPurchases() }, [loadPurchases])

  if (!canManagePurchases) return <Navigate to="/" replace />

  const filtered = purchases.filter(
    (p) =>
      !search ||
      p.vendor_name.toLowerCase().includes(search.toLowerCase()) ||
      p.reference_no?.toLowerCase().includes(search.toLowerCase()) ||
      p.vendor_gstin?.toLowerCase().includes(search.toLowerCase()) ||
      p.purchase_items?.some((item) => item.description.toLowerCase().includes(search.toLowerCase())),
  )

  const totalAmount = filtered.reduce((sum, p) => sum + Number(p.amount), 0)
  const totalGst = filtered.reduce((sum, p) => sum + Number(p.gst_amount ?? 0), 0)

  const handleSubmit = async (values: PurchaseSubmitValues) => {
    if (!user) return
    setSubmitting(true)

    const header = {
      transaction_date: values.transaction_date,
      vendor_name: values.vendor_name,
      vendor_gstin: values.vendor_gstin,
      amount: values.amount,
      gst_rate: values.gst_rate,
      gst_type: values.gst_type,
      is_inter_state: values.is_inter_state,
      taxable_amount: values.taxable_amount,
      cgst_amount: values.cgst_amount,
      sgst_amount: values.sgst_amount,
      igst_amount: values.igst_amount,
      gst_amount: values.gst_amount,
      payment_method: values.payment_method,
      reference_no: values.reference_no,
      notes: values.notes,
      items: [],
    }

    if (editing) {
      const { error } = await supabase.from('purchases').update(header).eq('id', editing.id)
      if (error) {
        alert(error.message)
        setSubmitting(false)
        return
      }
      const itemsError = await savePurchaseItems(editing.id, values.line_items)
      if (itemsError) {
        alert(itemsError.message)
        setSubmitting(false)
        return
      }
    } else {
      const { data, error } = await supabase
        .from('purchases')
        .insert({ ...header, created_by: user.id })
        .select('id')
        .single()

      if (error || !data) {
        alert(error?.message ?? 'Failed to save purchase')
        setSubmitting(false)
        return
      }

      const itemsError = await savePurchaseItems(data.id, values.line_items)
      if (itemsError) {
        alert(itemsError.message)
        setSubmitting(false)
        return
      }
    }

    setSubmitting(false)
    setDialogOpen(false)
    setEditing(null)
    loadPurchases()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this purchase record?')) return
    const { error } = await supabase.from('purchases').delete().eq('id', id)
    if (error) alert(error.message)
    else loadPurchases()
  }

  const lineItemCount = (purchase: Purchase) => purchase.purchase_items?.length ?? 0

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Purchases"
        description="Record detailed GST invoices with line-item breakdown"
        icon={ShoppingCart}
        action={
          <Button onClick={() => { setEditing(null); setDialogOpen(true) }} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Purchase
          </Button>
        }
      />

      <FilterBar>
        <FilterField label="Search" className="sm:min-w-[200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
            <Input className="pl-9" placeholder="Vendor, item, GSTIN..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </FilterField>
        <FilterField label="From">
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </FilterField>
        <FilterField label="To">
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </FilterField>
        <div className="flex items-end gap-3">
          <div className="rounded-xl bg-[var(--color-accent)] px-4 py-2.5 ring-1 ring-[var(--color-border)]">
            <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Total GST</p>
            <p className="font-brand font-semibold text-[var(--color-gold-dark)]">{formatCurrency(totalGst)}</p>
          </div>
          <div className="rounded-xl bg-[var(--color-accent)] px-4 py-2.5 ring-1 ring-[var(--color-border)]">
            <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Grand Total</p>
            <p className="font-brand font-semibold text-[var(--color-gold-dark)]">{formatCurrency(totalAmount)}</p>
          </div>
        </div>
      </FilterBar>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>All Purchases</CardTitle>
            <CardDescription>{filtered.length} invoice(s)</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--color-gold)]" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="No purchases yet"
              description="Add your first purchase invoice with item-wise GST details."
              action={
                <Button onClick={() => { setEditing(null); setDialogOpen(true) }} className="gap-2">
                  <Plus className="h-4 w-4" /> Add Purchase
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead className="text-right">Taxable</TableHead>
                    <TableHead className="text-right">GST</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{formatDate(p.transaction_date)}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{p.vendor_name}</p>
                          <p className="font-mono text-[10px] text-[var(--color-muted-foreground)]">
                            {p.vendor_gstin ?? 'No GSTIN'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-[var(--color-muted-foreground)]">{p.reference_no ?? '—'}</TableCell>
                      <TableCell>{lineItemCount(p)} line(s)</TableCell>
                      <TableCell className="text-right">{formatCurrencyDetailed(Number(p.taxable_amount ?? p.amount))}</TableCell>
                      <TableCell className="text-right">{formatCurrencyDetailed(Number(p.gst_amount ?? 0))}</TableCell>
                      <TableCell className="text-right font-brand font-semibold">{formatCurrency(Number(p.amount))}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:bg-[var(--color-accent)] hover:text-[var(--color-gold-dark)]"
                            onClick={() => { setViewing(p); setViewOpen(true) }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:bg-[var(--color-accent)] hover:text-[var(--color-gold-dark)]"
                            onClick={() => { setEditing(p); setDialogOpen(true) }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {canDeleteTransactions && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="hover:bg-red-50 hover:text-[var(--color-destructive)]"
                              onClick={() => handleDelete(p.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Purchase Invoice' : 'New Purchase Invoice'}</DialogTitle>
          </DialogHeader>
          <PurchaseForm
            defaultValues={editing ? purchaseFormDefaults(editing) : undefined}
            onSubmit={handleSubmit}
            onCancel={() => setDialogOpen(false)}
            submitting={submitting}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>Purchase Invoice</DialogTitle>
          </DialogHeader>
          {viewing && (
            <PurchaseInvoiceView
              purchase={viewing}
              lineItems={(viewing.purchase_items ?? []).sort((a, b) => a.line_no - b.line_no)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

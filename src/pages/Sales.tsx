import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Receipt, Search, Loader2, Eye } from 'lucide-react'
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
import { SaleForm, type SaleSubmitValues } from '@/components/forms/SaleForm'
import { SaleInvoiceView } from '@/components/sales/SaleInvoiceView'
import { formatCurrency, formatCurrencyDetailed, formatDate } from '@/lib/utils'
import type { Sale, SaleLineItem } from '@/types'

function saleFormDefaults(sale: Sale) {
  return {
    transaction_date: sale.transaction_date,
    customer_name: sale.customer_name,
    customer_gstin: sale.customer_gstin ?? '',
    default_gst_rate: Number(sale.gst_rate ?? 18),
    is_inter_state: sale.is_inter_state ?? false,
    payment_method: sale.payment_method,
    reference_no: sale.reference_no ?? '',
    notes: sale.notes ?? '',
    line_items: sale.sale_items ?? [],
  }
}

async function saveSaleItems(saleId: string, items: SaleLineItem[]) {
  const { error: deleteError } = await supabase.from('sale_items').delete().eq('sale_id', saleId)
  if (deleteError) return deleteError

  if (items.length === 0) return null

  const rows = items.map(({ id: _id, ...item }) => ({
    sale_id: saleId,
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

  const { error } = await supabase.from('sale_items').insert(rows)
  return error
}

export function Sales() {
  const { canDeleteTransactions, canViewAllSales, user } = useAuth()
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [editing, setEditing] = useState<Sale | null>(null)
  const [viewing, setViewing] = useState<Sale | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const loadSales = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('sales')
      .select('*, sale_items(*)')
      .order('transaction_date', { ascending: false })
      .order('line_no', { foreignTable: 'sale_items', ascending: true })

    if (dateFrom) query = query.gte('transaction_date', dateFrom)
    if (dateTo) query = query.lte('transaction_date', dateTo)

    const { data, error } = await query
    if (error) console.error(error)
    setSales((data as Sale[]) ?? [])
    setLoading(false)
  }, [dateFrom, dateTo])

  useEffect(() => { loadSales() }, [loadSales])

  const filtered = sales.filter(
    (s) =>
      !search ||
      s.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      s.reference_no?.toLowerCase().includes(search.toLowerCase()) ||
      s.customer_gstin?.toLowerCase().includes(search.toLowerCase()) ||
      s.sale_items?.some((item) => item.description.toLowerCase().includes(search.toLowerCase())),
  )

  const totalAmount = filtered.reduce((sum, s) => sum + Number(s.amount), 0)
  const totalGst = filtered.reduce((sum, s) => sum + Number(s.gst_amount ?? 0), 0)
  const canEdit = (sale: Sale) => canViewAllSales || sale.created_by === user?.id

  const handleSubmit = async (values: SaleSubmitValues) => {
    if (!user) return
    setSubmitting(true)

    const header = {
      transaction_date: values.transaction_date,
      customer_name: values.customer_name,
      customer_gstin: values.customer_gstin,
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
      const { error } = await supabase.from('sales').update(header).eq('id', editing.id)
      if (error) {
        alert(error.message)
        setSubmitting(false)
        return
      }
      const itemsError = await saveSaleItems(editing.id, values.line_items)
      if (itemsError) {
        alert(itemsError.message)
        setSubmitting(false)
        return
      }
    } else {
      const { data, error } = await supabase
        .from('sales')
        .insert({ ...header, created_by: user.id })
        .select('id')
        .single()

      if (error || !data) {
        alert(error?.message ?? 'Failed to save sale')
        setSubmitting(false)
        return
      }

      const itemsError = await saveSaleItems(data.id, values.line_items)
      if (itemsError) {
        alert(itemsError.message)
        setSubmitting(false)
        return
      }
    }

    setSubmitting(false)
    setDialogOpen(false)
    setEditing(null)
    loadSales()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this sale record?')) return
    const { error } = await supabase.from('sales').delete().eq('id', id)
    if (error) alert(error.message)
    else loadSales()
  }

  const lineItemCount = (sale: Sale) => sale.sale_items?.length ?? 0

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Sales"
        description="Record detailed GST invoices with line-item breakdown"
        icon={Receipt}
        action={
          <Button onClick={() => { setEditing(null); setDialogOpen(true) }} className="gap-2">
            <Plus className="h-4 w-4" /> Add Sale
          </Button>
        }
      />

      <FilterBar>
        <FilterField label="Search" className="sm:min-w-[200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
            <Input className="pl-9" placeholder="Customer, item, GSTIN..." value={search} onChange={(e) => setSearch(e.target.value)} />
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
        <CardHeader>
          <CardTitle>All Sales</CardTitle>
          <CardDescription>{filtered.length} invoice(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--color-gold)]" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No sales yet"
              description="Add your first sale invoice with item-wise GST details."
              action={
                <Button onClick={() => { setEditing(null); setDialogOpen(true) }} className="gap-2">
                  <Plus className="h-4 w-4" /> Add Sale
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead className="text-right">Taxable</TableHead>
                    <TableHead className="text-right">GST</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{formatDate(s.transaction_date)}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{s.customer_name}</p>
                          <p className="font-mono text-[10px] text-[var(--color-muted-foreground)]">
                            {s.customer_gstin ?? 'No GSTIN'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-[var(--color-muted-foreground)]">{s.reference_no ?? '—'}</TableCell>
                      <TableCell>{lineItemCount(s)} line(s)</TableCell>
                      <TableCell className="text-right">{formatCurrencyDetailed(Number(s.taxable_amount ?? s.amount))}</TableCell>
                      <TableCell className="text-right">{formatCurrencyDetailed(Number(s.gst_amount ?? 0))}</TableCell>
                      <TableCell className="text-right font-brand font-semibold">{formatCurrency(Number(s.amount))}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:bg-[var(--color-accent)] hover:text-[var(--color-gold-dark)]"
                            onClick={() => { setViewing(s); setViewOpen(true) }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {canEdit(s) && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="hover:bg-[var(--color-accent)] hover:text-[var(--color-gold-dark)]"
                                onClick={() => { setEditing(s); setDialogOpen(true) }}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              {canDeleteTransactions && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="hover:bg-red-50 hover:text-[var(--color-destructive)]"
                                  onClick={() => handleDelete(s.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </>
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
            <DialogTitle>{editing ? 'Edit Sale Invoice' : 'New Sale Invoice'}</DialogTitle>
          </DialogHeader>
          <SaleForm
            defaultValues={editing ? saleFormDefaults(editing) : undefined}
            onSubmit={handleSubmit}
            onCancel={() => setDialogOpen(false)}
            submitting={submitting}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>Sale Invoice</DialogTitle>
          </DialogHeader>
          {viewing && (
            <SaleInvoiceView
              sale={viewing}
              lineItems={(viewing.sale_items ?? []).sort((a, b) => a.line_no - b.line_no)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

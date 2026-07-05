import { z } from 'zod'
import { useForm, useWatch, type Control, type FieldValues, type UseFormRegister, type UseFormSetValue } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { InvoiceLineItemsEditor, useComputedLineItems } from '@/components/forms/InvoiceLineItemsEditor'
import { PAYMENT_METHODS, type GstAmountType, type PaymentMethod, type PurchaseLineItem } from '@/types'
import { createEmptyLineItem, isValidGstin } from '@/lib/gst'
import { todayISO } from '@/lib/utils'

const lineItemSchema = z.object({
  description: z.string().min(1, 'Description required'),
  hsn_code: z.string().optional(),
  qty: z.number({ error: 'Qty required' }).positive('Qty must be > 0'),
  unit: z.string().min(1),
  rate: z.number({ error: 'Rate required' }).nonnegative('Rate must be >= 0'),
  gst_rate: z.number(),
})

const purchaseSchema = z.object({
  transaction_date: z.string().min(1, 'Date is required'),
  vendor_name: z.string().min(1, 'Vendor name is required'),
  vendor_gstin: z
    .string()
    .optional()
    .refine((value) => isValidGstin(value ?? ''), 'Enter a valid 15-character GSTIN'),
  default_gst_rate: z.number(),
  is_inter_state: z.boolean(),
  payment_method: z.enum(['cash', 'upi', 'bank', 'credit']),
  reference_no: z.string().optional(),
  notes: z.string().optional(),
  line_items: z.array(lineItemSchema).min(1, 'Add at least one line item'),
})

type PurchaseFormValues = z.infer<typeof purchaseSchema>

export interface PurchaseSubmitValues {
  transaction_date: string
  vendor_name: string
  vendor_gstin: string | null
  amount: number
  gst_rate: number
  gst_type: GstAmountType
  is_inter_state: boolean
  taxable_amount: number
  cgst_amount: number
  sgst_amount: number
  igst_amount: number
  gst_amount: number
  payment_method: PaymentMethod
  reference_no: string | null
  notes: string | null
  line_items: PurchaseLineItem[]
}

interface PurchaseFormProps {
  defaultValues?: Partial<Omit<PurchaseFormValues, 'line_items'>> & {
    vendor_gstin?: string | null
    line_items?: PurchaseLineItem[]
  }
  onSubmit: (values: PurchaseSubmitValues) => Promise<void>
  onCancel: () => void
  submitting?: boolean
}

function lineItemsFromPurchase(items?: PurchaseLineItem[]) {
  if (!items?.length) return [createEmptyLineItem()]
  return items
    .sort((a, b) => a.line_no - b.line_no)
    .map((item) => ({
      description: item.description,
      hsn_code: item.hsn_code ?? '',
      qty: Number(item.qty),
      unit: item.unit,
      rate: Number(item.rate),
      gst_rate: Number(item.gst_rate),
    }))
}

export function PurchaseForm({ defaultValues, onSubmit, onCancel, submitting }: PurchaseFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<PurchaseFormValues>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: (() => {
      const base: PurchaseFormValues = {
        transaction_date: todayISO(),
        vendor_name: '',
        vendor_gstin: '',
        default_gst_rate: 18,
        is_inter_state: false,
        payment_method: 'cash',
        reference_no: '',
        notes: '',
        line_items: [createEmptyLineItem()],
      }
      if (!defaultValues) return base
      return {
        ...base,
        ...defaultValues,
        vendor_gstin: defaultValues.vendor_gstin ?? '',
        line_items: defaultValues.line_items?.length
          ? lineItemsFromPurchase(defaultValues.line_items)
          : [createEmptyLineItem(defaultValues.default_gst_rate ?? 18)],
      }
    })(),
  })

  const paymentMethod = watch('payment_method')
  const isInterState = watch('is_inter_state')
  const lineItems = useWatch({ control, name: 'line_items' })
  const { computed, totals } = useComputedLineItems(lineItems, isInterState)

  const handleFormSubmit = async (values: PurchaseFormValues) => {
    const validLines = computed.filter(
      (line) => line.description.trim() && line.qty > 0 && line.rate >= 0,
    )

    if (validLines.length === 0) return

    const gstRates = [...new Set(validLines.map((line) => line.gst_rate))]
    const headerGstRate = gstRates.length === 1 ? gstRates[0] : 0

    await onSubmit({
      transaction_date: values.transaction_date,
      vendor_name: values.vendor_name,
      vendor_gstin: values.vendor_gstin?.trim().toUpperCase() || null,
      amount: totals.total_amount,
      gst_rate: headerGstRate,
      gst_type: 'exclusive',
      is_inter_state: values.is_inter_state,
      taxable_amount: totals.taxable_amount,
      cgst_amount: totals.cgst_amount,
      sgst_amount: totals.sgst_amount,
      igst_amount: totals.igst_amount,
      gst_amount: totals.gst_amount,
      payment_method: values.payment_method,
      reference_no: values.reference_no || null,
      notes: values.notes || null,
      line_items: validLines,
    })
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="transaction_date">Date</Label>
          <Input id="transaction_date" type="date" {...register('transaction_date')} />
          {errors.transaction_date && (
            <p className="text-sm text-[var(--color-destructive)]">{errors.transaction_date.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="vendor_name">Vendor Name</Label>
          <Input id="vendor_name" placeholder="Enter vendor name" {...register('vendor_name')} />
          {errors.vendor_name && (
            <p className="text-sm text-[var(--color-destructive)]">{errors.vendor_name.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="vendor_gstin">Vendor GSTIN</Label>
          <Input
            id="vendor_gstin"
            placeholder="22AAAAA0000A1Z5"
            maxLength={15}
            className="uppercase"
            {...register('vendor_gstin')}
          />
          {errors.vendor_gstin && (
            <p className="text-sm text-[var(--color-destructive)]">{errors.vendor_gstin.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="reference_no">Invoice / Bill No.</Label>
          <Input id="reference_no" placeholder="Vendor invoice number" {...register('reference_no')} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Supply Type</Label>
          <Select
            value={isInterState ? 'inter' : 'intra'}
            onValueChange={(v) => setValue('is_inter_state', v === 'inter')}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select supply type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="intra">Intra-state (CGST + SGST)</SelectItem>
              <SelectItem value="inter">Inter-state (IGST)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Payment Method</Label>
          <Select
            value={paymentMethod}
            onValueChange={(v) => setValue('payment_method', v as PaymentMethod)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select method" />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_METHODS.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-accent)]/40 p-4">
        <InvoiceLineItemsEditor
          control={control as unknown as Control<FieldValues>}
          register={register as unknown as UseFormRegister<FieldValues>}
          setValue={setValue as unknown as UseFormSetValue<FieldValues>}
          errors={errors}
        />
        {Array.isArray(errors.line_items) &&
          errors.line_items.map((err, i) =>
            err?.description ? (
              <p key={i} className="mt-1 text-sm text-[var(--color-destructive)]">
                Row {i + 1}: {err.description.message}
              </p>
            ) : null,
          )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" placeholder="Additional notes..." rows={2} {...register('notes')} />
      </div>

      <div className="flex justify-end gap-3 border-t border-[var(--color-border)] pt-5">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting || totals.total_amount <= 0}>
          {submitting ? 'Saving...' : defaultValues?.vendor_name ? 'Update Purchase' : 'Save Purchase'}
        </Button>
      </div>
    </form>
  )
}

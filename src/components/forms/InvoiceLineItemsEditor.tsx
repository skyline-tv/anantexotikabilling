import { Plus, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { useFieldArray, useWatch, type Control, type FieldErrors, type FieldValues, type UseFormRegister, type UseFormSetValue } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { GST_RATES, ITEM_UNITS, type PurchaseLineItemInput } from '@/types'
import { aggregateLineItems, calculateLineItem, createEmptyLineItem } from '@/lib/gst'
import { formatCurrencyDetailed } from '@/lib/utils'

interface InvoiceLineItemsEditorProps {
  control: Control<FieldValues>
  register: UseFormRegister<FieldValues>
  setValue: UseFormSetValue<FieldValues>
  errors?: FieldErrors<FieldValues>
}

export function InvoiceLineItemsEditor({
  control,
  register,
  setValue,
  errors,
}: InvoiceLineItemsEditorProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'line_items',
  })

  const lineItems = (useWatch({ control, name: 'line_items' }) ?? []) as PurchaseLineItemInput[]
  const isInterState = useWatch({ control, name: 'is_inter_state' }) ?? false
  const defaultGstRate = useWatch({ control, name: 'default_gst_rate' }) ?? 18

  const computedLines = useMemo(
    () =>
      lineItems.map((item, index) =>
        calculateLineItem(
          {
            description: item?.description ?? '',
            hsn_code: item?.hsn_code ?? '',
            qty: Number(item?.qty) || 0,
            unit: item?.unit ?? 'pcs',
            rate: Number(item?.rate) || 0,
            gst_rate: Number(item?.gst_rate) || 0,
          },
          isInterState,
          index + 1,
        ),
      ),
    [lineItems, isInterState],
  )

  const totals = useMemo(() => aggregateLineItems(computedLines), [computedLines])

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--color-gold-dark)]">
          Invoice Line Items
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => append(createEmptyLineItem(defaultGstRate))}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Row
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="bg-[var(--color-accent)]/60 text-left text-[11px] uppercase tracking-wide text-[var(--color-muted-foreground)]">
            <tr>
              <th className="px-2 py-2.5 font-semibold">#</th>
              <th className="px-2 py-2.5 font-semibold min-w-[140px]">Description</th>
              <th className="px-2 py-2.5 font-semibold">HSN</th>
              <th className="px-2 py-2.5 font-semibold">Qty</th>
              <th className="px-2 py-2.5 font-semibold">Unit</th>
              <th className="px-2 py-2.5 font-semibold">Rate</th>
              <th className="px-2 py-2.5 font-semibold">GST%</th>
              <th className="px-2 py-2.5 font-semibold text-right">Taxable</th>
              {isInterState ? (
                <th className="px-2 py-2.5 font-semibold text-right">IGST</th>
              ) : (
                <>
                  <th className="px-2 py-2.5 font-semibold text-right">CGST</th>
                  <th className="px-2 py-2.5 font-semibold text-right">SGST</th>
                </>
              )}
              <th className="px-2 py-2.5 font-semibold text-right">Total</th>
              <th className="px-2 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {fields.map((field, index) => {
              const line = computedLines[index]
              return (
                <tr key={field.id} className="border-t border-[var(--color-border)] align-top">
                  <td className="px-2 py-2 text-[var(--color-muted-foreground)]">{index + 1}</td>
                  <td className="px-2 py-2">
                    <Input
                      placeholder="Item name"
                      className="min-w-[130px]"
                      {...register(`line_items.${index}.description`)}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      placeholder="HSN"
                      className="w-20 font-mono text-xs"
                      {...register(`line_items.${index}.hsn_code`)}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      step="0.001"
                      min="0"
                      className="w-16"
                      {...register(`line_items.${index}.qty`, { valueAsNumber: true })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Select
                      value={lineItems[index]?.unit ?? 'pcs'}
                      onValueChange={(v) => setValue(`line_items.${index}.unit`, v)}
                    >
                      <SelectTrigger className="w-[72px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ITEM_UNITS.map((unit) => (
                          <SelectItem key={unit.value} value={unit.value}>
                            {unit.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      className="w-24"
                      {...register(`line_items.${index}.rate`, { valueAsNumber: true })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Select
                      value={String(lineItems[index]?.gst_rate ?? defaultGstRate)}
                      onValueChange={(v) => setValue(`line_items.${index}.gst_rate`, Number(v))}
                    >
                      <SelectTrigger className="w-[72px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GST_RATES.map((rate) => (
                          <SelectItem key={rate.value} value={String(rate.value)}>
                            {rate.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums text-[var(--color-muted-foreground)]">
                    {formatCurrencyDetailed(line?.taxable_amount ?? 0)}
                  </td>
                  {isInterState ? (
                    <td className="px-2 py-2 text-right tabular-nums text-[var(--color-muted-foreground)]">
                      {formatCurrencyDetailed(line?.igst_amount ?? 0)}
                    </td>
                  ) : (
                    <>
                      <td className="px-2 py-2 text-right tabular-nums text-[var(--color-muted-foreground)]">
                        {formatCurrencyDetailed(line?.cgst_amount ?? 0)}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-[var(--color-muted-foreground)]">
                        {formatCurrencyDetailed(line?.sgst_amount ?? 0)}
                      </td>
                    </>
                  )}
                  <td className="px-2 py-2 text-right font-medium tabular-nums">
                    {formatCurrencyDetailed(line?.line_total ?? 0)}
                  </td>
                  <td className="px-2 py-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-[var(--color-destructive)]"
                      disabled={fields.length <= 1}
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="border-t border-[var(--color-border)] bg-[var(--color-card)]">
            <tr className="font-medium">
              <td colSpan={7} className="px-2 py-3 text-right text-[var(--color-gold-dark)]">
                Invoice Total
              </td>
              <td className="px-2 py-3 text-right tabular-nums">{formatCurrencyDetailed(totals.taxable_amount)}</td>
              {isInterState ? (
                <td className="px-2 py-3 text-right tabular-nums">{formatCurrencyDetailed(totals.igst_amount)}</td>
              ) : (
                <>
                  <td className="px-2 py-3 text-right tabular-nums">{formatCurrencyDetailed(totals.cgst_amount)}</td>
                  <td className="px-2 py-3 text-right tabular-nums">{formatCurrencyDetailed(totals.sgst_amount)}</td>
                </>
              )}
              <td className="px-2 py-3 text-right font-brand font-semibold tabular-nums text-[var(--color-gold-dark)]">
                {formatCurrencyDetailed(totals.total_amount)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      {errors?.line_items && !Array.isArray(errors.line_items) && errors.line_items.message && (
        <p className="text-sm text-[var(--color-destructive)]">{String(errors.line_items.message)}</p>
      )}
    </div>
  )
}

export function useComputedLineItems(
  lineItems: PurchaseLineItemInput[] | undefined,
  isInterState: boolean,
) {
  return useMemo(() => {
    const items = lineItems ?? []
    const computed = items.map((item, index) =>
      calculateLineItem(
        {
          description: item?.description ?? '',
          hsn_code: item?.hsn_code ?? '',
          qty: Number(item?.qty) || 0,
          unit: item?.unit ?? 'pcs',
          rate: Number(item?.rate) || 0,
          gst_rate: Number(item?.gst_rate) || 0,
        },
        isInterState,
        index + 1,
      ),
    )
    return { computed, totals: aggregateLineItems(computed) }
  }, [lineItems, isInterState])
}

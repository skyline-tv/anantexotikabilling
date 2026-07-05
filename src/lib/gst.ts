import type { GstAmountType, PurchaseLineItem, PurchaseLineItemInput } from '@/types'

export interface GstBreakdown {
  taxable_amount: number
  gst_amount: number
  cgst_amount: number
  sgst_amount: number
  igst_amount: number
  total_amount: number
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

export function calculateLineItem(
  input: PurchaseLineItemInput,
  isInterState: boolean,
  lineNo: number,
): PurchaseLineItem {
  const taxable_amount = roundMoney(input.qty * input.rate)
  const gst_amount = roundMoney(taxable_amount * (input.gst_rate / 100))
  let cgst_amount = 0
  let sgst_amount = 0
  let igst_amount = 0

  if (isInterState) {
    igst_amount = gst_amount
  } else {
    cgst_amount = roundMoney(gst_amount / 2)
    sgst_amount = roundMoney(gst_amount - cgst_amount)
  }

  return {
    line_no: lineNo,
    description: input.description.trim(),
    hsn_code: (input.hsn_code ?? '').trim() || null,
    qty: input.qty,
    unit: input.unit,
    rate: input.rate,
    gst_rate: input.gst_rate,
    taxable_amount,
    cgst_amount,
    sgst_amount,
    igst_amount,
    gst_amount,
    line_total: roundMoney(taxable_amount + gst_amount),
  }
}

export function aggregateLineItems(items: PurchaseLineItem[]): GstBreakdown {
  return items.reduce(
    (totals, item) => ({
      taxable_amount: roundMoney(totals.taxable_amount + item.taxable_amount),
      gst_amount: roundMoney(totals.gst_amount + item.gst_amount),
      cgst_amount: roundMoney(totals.cgst_amount + item.cgst_amount),
      sgst_amount: roundMoney(totals.sgst_amount + item.sgst_amount),
      igst_amount: roundMoney(totals.igst_amount + item.igst_amount),
      total_amount: roundMoney(totals.total_amount + item.line_total),
    }),
    {
      taxable_amount: 0,
      gst_amount: 0,
      cgst_amount: 0,
      sgst_amount: 0,
      igst_amount: 0,
      total_amount: 0,
    },
  )
}

export function createEmptyLineItem(defaultGstRate = 18): PurchaseLineItemInput {
  return {
    description: '',
    hsn_code: '',
    qty: 1,
    unit: 'pcs',
    rate: 0,
    gst_rate: defaultGstRate,
  }
}

export function calculateGstBreakdown(
  enteredAmount: number,
  gstRate: number,
  gstType: GstAmountType,
  isInterState: boolean,
): GstBreakdown {
  const rate = gstRate / 100
  let taxable_amount: number
  let gst_amount: number
  let total_amount: number

  if (gstType === 'inclusive') {
    total_amount = enteredAmount
    taxable_amount = rate > 0 ? roundMoney(enteredAmount / (1 + rate)) : enteredAmount
    gst_amount = roundMoney(total_amount - taxable_amount)
  } else {
    taxable_amount = enteredAmount
    gst_amount = roundMoney(taxable_amount * rate)
    total_amount = roundMoney(taxable_amount + gst_amount)
  }

  let cgst_amount = 0
  let sgst_amount = 0
  let igst_amount = 0

  if (isInterState) {
    igst_amount = gst_amount
  } else {
    cgst_amount = roundMoney(gst_amount / 2)
    sgst_amount = roundMoney(gst_amount - cgst_amount)
  }

  return {
    taxable_amount,
    gst_amount,
    cgst_amount,
    sgst_amount,
    igst_amount,
    total_amount,
  }
}

export function isValidGstin(value: string): boolean {
  if (!value) return true
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(value.toUpperCase())
}

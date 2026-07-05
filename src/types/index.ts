export type UserRole = 'admin' | 'manager' | 'cashier'
export type PaymentMethod = 'cash' | 'upi' | 'bank' | 'credit'
export type GstAmountType = 'inclusive' | 'exclusive'

export interface TransactionItem {
  description: string
  qty: number
  rate: number
}

export interface PurchaseLineItem {
  id?: string
  line_no: number
  description: string
  hsn_code: string | null
  qty: number
  unit: string
  rate: number
  gst_rate: number
  taxable_amount: number
  cgst_amount: number
  sgst_amount: number
  igst_amount: number
  gst_amount: number
  line_total: number
}

export interface PurchaseLineItemInput {
  description: string
  hsn_code?: string
  qty: number
  unit: string
  rate: number
  gst_rate: number
}

export type SaleLineItem = PurchaseLineItem
export type SaleLineItemInput = PurchaseLineItemInput

export interface Profile {
  id: string
  full_name: string
  email: string
  phone: string | null
  role: UserRole
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Purchase {
  id: string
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
  items: TransactionItem[]
  purchase_items?: PurchaseLineItem[]
  created_by: string
  created_at: string
  updated_at: string
}

export interface Sale {
  id: string
  transaction_date: string
  customer_name: string
  customer_gstin: string | null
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
  items: TransactionItem[]
  sale_items?: SaleLineItem[]
  created_by: string
  created_at: string
  updated_at: string
}

export type PurchaseInsert = Omit<Purchase, 'id' | 'created_at' | 'updated_at'>
export type SaleInsert = Omit<Sale, 'id' | 'created_at' | 'updated_at'>

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank', label: 'Bank Transfer' },
  { value: 'credit', label: 'Credit' },
]

export const USER_ROLES: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'cashier', label: 'Cashier' },
]

export const GST_RATES: { value: number; label: string }[] = [
  { value: 5, label: '5%' },
  { value: 12, label: '12%' },
  { value: 18, label: '18%' },
  { value: 28, label: '28%' },
]

export const GST_AMOUNT_TYPES: { value: GstAmountType; label: string }[] = [
  { value: 'inclusive', label: 'GST Inclusive (total on invoice)' },
  { value: 'exclusive', label: 'GST Exclusive (taxable value)' },
]

export const ITEM_UNITS: { value: string; label: string }[] = [
  { value: 'pcs', label: 'Pcs' },
  { value: 'kg', label: 'Kg' },
  { value: 'g', label: 'Gram' },
  { value: 'ltr', label: 'Ltr' },
  { value: 'mtr', label: 'Mtr' },
  { value: 'box', label: 'Box' },
  { value: 'set', label: 'Set' },
]

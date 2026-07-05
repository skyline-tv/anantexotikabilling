import { z } from 'zod'
import { useForm } from 'react-hook-form'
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
import { PAYMENT_METHODS, type PaymentMethod } from '@/types'
import { todayISO } from '@/lib/utils'

const transactionSchema = z.object({
  transaction_date: z.string().min(1, 'Date is required'),
  party_name: z.string().min(1, 'Name is required'),
  amount: z.number({ error: 'Amount is required' }).positive('Amount must be greater than 0'),
  payment_method: z.enum(['cash', 'upi', 'bank', 'credit']),
  reference_no: z.string().optional(),
  notes: z.string().optional(),
})

export type TransactionFormValues = z.infer<typeof transactionSchema>

interface TransactionFormProps {
  type: 'purchase' | 'sale'
  defaultValues?: Partial<TransactionFormValues>
  onSubmit: (values: TransactionFormValues) => Promise<void>
  onCancel: () => void
  submitting?: boolean
}

export function TransactionForm({
  type,
  defaultValues,
  onSubmit,
  onCancel,
  submitting,
}: TransactionFormProps) {
  const partyLabel = type === 'purchase' ? 'Vendor Name' : 'Customer Name'

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      transaction_date: todayISO(),
      party_name: '',
      amount: undefined,
      payment_method: 'cash',
      reference_no: '',
      notes: '',
      ...defaultValues,
    },
  })

  const paymentMethod = watch('payment_method')

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="transaction_date">Date</Label>
          <Input id="transaction_date" type="date" {...register('transaction_date')} />
          {errors.transaction_date && (
            <p className="text-sm text-[var(--color-destructive)]">{errors.transaction_date.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="party_name">{partyLabel}</Label>
          <Input id="party_name" placeholder={`Enter ${partyLabel.toLowerCase()}`} {...register('party_name')} />
          {errors.party_name && (
            <p className="text-sm text-[var(--color-destructive)]">{errors.party_name.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount (INR)</Label>
          <Input id="amount" type="number" step="0.01" min="0" placeholder="0" {...register('amount', { valueAsNumber: true })} />
          {errors.amount && (
            <p className="text-sm text-[var(--color-destructive)]">{errors.amount.message}</p>
          )}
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

      <div className="space-y-2">
        <Label htmlFor="reference_no">Reference / Invoice No. (optional)</Label>
        <Input id="reference_no" placeholder="Bill or invoice number" {...register('reference_no')} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" placeholder="Additional notes..." rows={3} {...register('notes')} />
      </div>

      <div className="flex justify-end gap-3 border-t border-[var(--color-border)] pt-5">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : defaultValues?.party_name ? 'Update Record' : 'Save Record'}
        </Button>
      </div>
    </form>
  )
}

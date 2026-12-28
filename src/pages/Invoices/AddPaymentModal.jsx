import { useEffect, useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import FormField from '../../components/common/FormField'
import Modal from '../../components/common/Modal'
import { useAddInvoicePayment } from '../../hooks/useInvoices'
import { inputClass } from '../../utils/helpers'

const paymentMethods = ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']

const todayDate = () => {
  const today = new Date()
  const offset = today.getTimezoneOffset()
  return new Date(today.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

const formatAmount = (value) => {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '—'
  return amount.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
  })
}

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

const paymentSchema = (balanceInPaise, today) =>
  z.object({
    amount: z
      .string()
      .trim()
      .min(1, 'Amount is required')
      .refine((value) => Number.isFinite(Number(value)), 'Enter a valid amount')
      .refine((value) => Number(value) > 0, 'Amount must be greater than 0')
      .refine(
        (value) => /^\d+(\.\d{1,2})?$/.test(value),
        'Amount can have at most 2 decimal places'
      )
      .refine(
        (value) => Math.round(Number(value) * 100) <= balanceInPaise,
        `Amount cannot exceed the balance of ${formatAmount(balanceInPaise / 100)}`
      ),
    method: z
      .string()
      .refine((value) => paymentMethods.includes(value), 'Select a payment method'),
    paidAt: z
      .string()
      .min(1, 'Payment date is required')
      .refine(
        isValidDate,
        'Enter a valid payment date'
      )
      .refine((value) => value <= today, 'Payment date cannot be in the future'),
    reference: z
      .string()
      .max(100, 'Reference must be 100 characters or fewer'),
  })

export default function AddPaymentModal({ invoice, onClose }) {
  const addPayment = useAddInvoicePayment()
  const grandTotal = Number(invoice.grandTotal) || 0
  const paidAmount = Number(invoice.paidAmount) || 0
  const balanceInPaise = Math.max(
    0,
    Math.round(grandTotal * 100) - Math.round(paidAmount * 100)
  )
  const balance = balanceInPaise / 100
  const today = todayDate()
  const schema = useMemo(
    () => paymentSchema(balanceInPaise, today),
    [balanceInPaise, today]
  )
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: balance.toFixed(2),
      method: '',
      paidAt: today,
      reference: '',
    },
  })

  useEffect(() => {
    reset({
      amount: balance.toFixed(2),
      method: '',
      paidAt: today,
      reference: '',
    })
  }, [balance, reset, today])

  const handleClose = () => {
    if (!addPayment.isPending) onClose()
  }

  const onSubmit = async (values) => {
    try {
      await addPayment.mutateAsync({
        id: invoice.id,
        payload: {
          amount: Number(values.amount),
          method: values.method,
          paidAt: values.paidAt,
          reference: values.reference.trim(),
        },
      })
      onClose()
    } catch {
      return
    }
  }

  return (
    <Modal open title="Add Payment" onClose={handleClose}>
      <div className="mb-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm">
        <div>
          <p className="text-xs text-slate-500">Invoice Number</p>
          <p className="mt-1 font-semibold text-slate-800">
            {invoice.invoiceNumber || '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Customer</p>
          <p className="mt-1 font-semibold text-slate-800">
            {invoice.customerName || invoice.customer?.name || '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Grand Total</p>
          <p className="mt-1 font-semibold text-slate-800">
            {formatAmount(grandTotal)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Received</p>
          <p className="mt-1 font-semibold text-slate-800">
            {formatAmount(paidAmount)}
          </p>
        </div>
        <div className="col-span-2">
          <p className="text-xs text-slate-500">Balance</p>
          <p className="mt-1 font-semibold text-slate-800">
            {formatAmount(balance)}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField label="Amount" required error={errors.amount}>
          <input
            type="number"
            min="0.01"
            max={balance}
            step="0.01"
            className={inputClass(errors.amount)}
            {...register('amount')}
          />
        </FormField>

        <FormField label="Payment Method" required error={errors.method}>
          <select
            className={inputClass(errors.method)}
            {...register('method')}
          >
            <option value="">Select payment method</option>
            {paymentMethods.map((method) => (
              <option key={method} value={method}>
                {method.replace('_', ' ')}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Payment Date" required error={errors.paidAt}>
          <input
            type="date"
            max={today}
            className={inputClass(errors.paidAt)}
            {...register('paidAt')}
          />
        </FormField>

        <FormField label="Reference" error={errors.reference}>
          <input
            type="text"
            maxLength={100}
            placeholder="Optional reference"
            className={inputClass(errors.reference)}
            {...register('reference')}
          />
        </FormField>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={addPayment.isPending}
            className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={addPayment.isPending}
            className="rounded-lg bg-[#6c5ce7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {addPayment.isPending ? 'Saving...' : 'Save Payment'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DataTable from '../../components/common/DataTable'
import { useInvoice } from '../../hooks/useInvoices'

const dash = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return dash(value)
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const formatMoney = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  const amount = Number(value)
  if (!Number.isFinite(amount)) return dash(value)
  return amount.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
  })
}

const paymentStatusClass = {
  PAID: 'bg-emerald-50 text-emerald-700',
  PARTIAL: 'bg-amber-50 text-amber-700',
  UNPAID: 'bg-rose-50 text-rose-700',
}

const itemColumns = [
  {
    header: 'Item',
    accessorKey: 'itemName',
    cell: ({ getValue }) => (
      <span className="font-semibold text-slate-800">{getValue() || '—'}</span>
    ),
  },
  {
    header: 'SKU',
    accessorKey: 'sku',
    cell: ({ getValue }) => <span className="text-slate-600">{getValue() || '—'}</span>,
  },
  {
    header: 'Qty',
    accessorKey: 'quantity',
    meta: { align: 'right' },
    cell: ({ getValue }) => <span className="text-slate-700">{getValue()}</span>,
  },
  {
    header: 'Unit Price',
    accessorKey: 'unitPrice',
    meta: { align: 'right' },
    cell: ({ getValue }) => (
      <span className="text-slate-700">{formatMoney(getValue())}</span>
    ),
  },
  {
    header: 'Line Total',
    accessorKey: 'lineTotal',
    meta: { align: 'right' },
    cell: ({ getValue }) => (
      <span className="font-semibold text-slate-800">{formatMoney(getValue())}</span>
    ),
  },
]

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-medium text-slate-500">{label}</p>
      <p className="break-words text-sm font-semibold text-slate-800">{children}</p>
    </div>
  )
}

export default function ViewInvoice() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: invoice, isLoading, isError, error } = useInvoice(id)

  if (isLoading) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        Loading invoice…
      </p>
    )
  }

  if (isError) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-red-500">
          {error?.message || 'Failed to load invoice'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/invoices')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Invoices
        </button>
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-slate-500">Invoice not found</p>
        <button
          type="button"
          onClick={() => navigate('/invoices')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Invoices
        </button>
      </div>
    )
  }

  const customer = invoice.customer ?? {}
  const items = invoice.items ?? []
  const payments = invoice.payments ?? []
  const statusClass =
    paymentStatusClass[invoice.paymentStatus] ??
    'bg-slate-100 text-slate-600'

  return (
    <div className="space-y-5">
      <Link
        to="/invoices"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6c5ce7] hover:text-[#5b4bd6]"
      >
        <ArrowLeft className="size-4" />
        Back to Invoices
      </Link>

      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800">
          Invoice Details
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View invoice information and items
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-7">
          <div>
            <h2 className="text-xl font-bold text-slate-800 sm:text-2xl">
              {invoice.invoiceNumber || '—'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Invoice Date: {formatDate(invoice.invoiceDate)}
            </p>
          </div>
          <span
            className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${statusClass}`}
          >
            {invoice.paymentStatus || '—'}
          </span>
        </div>

        <div className="border-t border-slate-200 px-5 py-5 sm:px-7 sm:py-6">
          <h3 className="mb-5 text-sm font-bold text-slate-800">
            Invoice Information
          </h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <DetailField label="Invoice No">{dash(invoice.invoiceNumber)}</DetailField>
            <DetailField label="Invoice Date">{formatDate(invoice.invoiceDate)}</DetailField>
            <DetailField label="Due Date">{formatDate(invoice.dueDate)}</DetailField>
            <DetailField label="Status">{dash(invoice.status)}</DetailField>
            <DetailField label="Customer">{dash(customer.name)}</DetailField>
            <DetailField label="Phone">{dash(customer.phone)}</DetailField>
            <DetailField label="GSTIN">{dash(customer.gstin)}</DetailField>
            <DetailField label="Billing Address">{dash(customer.address)}</DetailField>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-5 sm:px-7 sm:py-6">
          <h3 className="mb-4 text-sm font-bold text-slate-800">Invoice Items</h3>
          <DataTable
            columns={itemColumns}
            data={items}
            emptyText="No invoice items found"
            minWidth={720}
          />
        </div>

        <div className="border-t border-slate-200 px-5 py-5 sm:px-7 sm:py-6">
          <h3 className="mb-5 text-sm font-bold text-slate-800">Payment Summary</h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            <DetailField label="Subtotal">{formatMoney(invoice.subtotal)}</DetailField>
            <DetailField label="Discount">{formatMoney(invoice.discountTotal)}</DetailField>
            <DetailField label="Tax">{formatMoney(invoice.taxTotal)}</DetailField>
            <DetailField label="Round Off">{formatMoney(invoice.roundOff)}</DetailField>
            <DetailField label="Grand Total">{formatMoney(invoice.grandTotal)}</DetailField>
            <DetailField label="Received">{formatMoney(invoice.paidAmount)}</DetailField>
            <DetailField label="Balance">{formatMoney(invoice.balance)}</DetailField>
            <DetailField label="Payment Status">{dash(invoice.paymentStatus)}</DetailField>
          </div>
        </div>

        {payments.length > 0 && (
          <div className="border-t border-slate-200 px-5 py-5 sm:px-7 sm:py-6">
            <h3 className="mb-4 text-sm font-bold text-slate-800">Payments</h3>
            <div className="space-y-3">
              {payments.map((payment, index) => (
                <div
                  key={`${payment.paidAt ?? 'payment'}-${index}`}
                  className="flex flex-col gap-1 rounded-lg bg-slate-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="font-semibold text-slate-800">
                    {formatMoney(payment.amount)}
                  </span>
                  <span className="text-slate-500">
                    {payment.method || '—'} · {formatDate(payment.paidAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

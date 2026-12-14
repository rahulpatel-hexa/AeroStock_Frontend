import { Eye, LoaderCircle } from 'lucide-react'
import InvoiceActionsMenu from './InvoiceActionsMenu'

const formatDate = (value) => {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const formatAmount = (value) => {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '—'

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

const invoiceStatusClass = {
  ISSUED: 'bg-blue-50 text-blue-700',
  CANCELLED: 'bg-rose-50 text-rose-700',
  DRAFT: 'bg-slate-100 text-slate-600',
}

export function getInvoiceColumns({
  currentPage,
  pageSize,
  onDownload,
  downloadingIds,
  onPreview,
  previewLoadingId,
  onAddPayment,
  openActionsInvoiceId,
  onActionsMenuChange,
  navigate,
}) {
  return [
    {
      header: 'SN',
      size: 60,
      cell: ({ row }) => (
        <span className="text-slate-600">
          {(currentPage - 1) * pageSize + row.index + 1}
        </span>
      ),
    },
    {
      header: 'Invoice No',
      accessorKey: 'invoiceNumber',
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-800">{getValue() || '—'}</span>
      ),
    },
    {
      header: 'Date',
      accessorKey: 'invoiceDate',
      cell: ({ getValue }) => (
        <span className="text-slate-600">{formatDate(getValue())}</span>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'customerName',
      cell: ({ getValue }) => (
        <span className="text-slate-700">{getValue() || '—'}</span>
      ),
    },
    {
      header: 'Grand Total',
      accessorKey: 'grandTotal',
      meta: { align: 'right' },
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-800">{formatAmount(getValue())}</span>
      ),
    },
    {
      header: 'Received',
      accessorKey: 'paidAmount',
      meta: { align: 'right' },
      cell: ({ getValue }) => (
        <span className="text-slate-700">{formatAmount(getValue())}</span>
      ),
    },
    {
      header: 'Balance',
      accessorKey: 'balance',
      meta: { align: 'right' },
      cell: ({ row }) => {
        const balance =
          Number(row.original.grandTotal) - Number(row.original.paidAmount)
        return <span className="text-slate-700">{formatAmount(balance)}</span>
      },
    },
    {
      header: 'Payment Status',
      accessorKey: 'paymentStatus',
      cell: ({ getValue }) => {
        const status = getValue()
        return (
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
              paymentStatusClass[status] ?? 'bg-slate-100 text-slate-600'
            }`}
          >
            {status || '—'}
          </span>
        )
      },
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: ({ getValue }) => {
        const status = getValue()
        return (
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
              invoiceStatusClass[status] ?? 'bg-slate-100 text-slate-600'
            }`}
          >
            {status || '—'}
          </span>
        )
      },
    },
    {
      header: 'Actions',
      size: 120,
      meta: { align: 'right', stopRowClick: true, noTruncate: true, isActions: true },
      cell: ({ row }) => {
        const invoice = row.original
        return (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => onPreview(invoice)}
              disabled={previewLoadingId === invoice.id}
              title="Preview invoice"
              aria-label="Preview invoice"
              className="flex size-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#6c5ce7] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {previewLoadingId === invoice.id ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Eye size={18} />
              )}
            </button>
            <InvoiceActionsMenu
              invoice={invoice}
              open={openActionsInvoiceId === invoice.id}
              onOpenChange={(open) =>
                onActionsMenuChange(open ? invoice.id : null)
              }
              onView={() => navigate(`/invoices/${invoice.id}`)}
              onAddPayment={() => onAddPayment(invoice)}
              onDownload={() => onDownload(invoice)}
              isDownloading={downloadingIds.has(invoice.id)}
            />
          </div>
        )
      },
    },
  ]
}

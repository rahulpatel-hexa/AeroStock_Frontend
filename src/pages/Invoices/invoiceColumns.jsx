import { Download, Eye, LoaderCircle, Pencil } from 'lucide-react'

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

export function getInvoiceColumns({
  currentPage,
  pageSize,
  onDownload,
  downloadingIds,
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
      header: 'Actions',
      size: 180,
      meta: { align: 'right', stopRowClick: true, noTruncate: true, isActions: true },
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={() => onDownload(row.original)}
            disabled={downloadingIds.has(row.original.id)}
            title="Download Invoice"
            aria-label="Download Invoice"
            className="flex items-center justify-center rounded-lg p-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-[#6c5ce7] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {downloadingIds.has(row.original.id) ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Download size={15} />
            )}
          </button>
          {/* <button
            type="button"
            disabled
            title="Invoice editing is not available yet"
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-300"
          >
            <Pencil size={15} /> Edit
          </button> */}
          <button
            type="button"
            disabled
            title="Invoice details are not available yet"
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-300"
          >
            <Eye size={15} /> View
          </button>
        </div>
      ),
    },
  ]
}

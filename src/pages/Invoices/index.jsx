import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import DataTable from '../../components/common/DataTable'
import Pagination from '../../components/common/Pagination'
import useDebounce from '../../hooks/useDebounce'
import { useInvoicesPage } from '../../hooks/useInvoices'
import { downloadInvoicePdf } from '../../services/invoiceService'
import { getInvoiceColumns } from './invoiceColumns'
import InvoicePreviewModal from './InvoicePreviewModal'
import AddPaymentModal from './AddPaymentModal'

const mapInvoice = (invoice) => ({
  ...invoice,
  customerName:
    invoice.customerName ??
    invoice.customer?.name ??
    invoice.customer?.customerName ??
    '—',
})

export default function Invoices() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const [paymentStatus, setPaymentStatus] = useState('')
  const [invoiceStatus, setInvoiceStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [downloadingIds, setDownloadingIds] = useState(() => new Set())
  const [previewInvoice, setPreviewInvoice] = useState(null)
  const [previewLoadingId, setPreviewLoadingId] = useState(null)
  const [paymentInvoice, setPaymentInvoice] = useState(null)
  const [openActionsInvoiceId, setOpenActionsInvoiceId] = useState(null)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  const listParams = useMemo(() => {
    const params = { page, limit: pageSize }
    if (debouncedSearch) params.search = debouncedSearch
    if (paymentStatus) params.paymentStatus = paymentStatus
    if (invoiceStatus) params.status = invoiceStatus
    return params
  }, [page, pageSize, debouncedSearch, paymentStatus, invoiceStatus])

  const { data, isLoading, isError, error } = useInvoicesPage(listParams)
  const invoices = useMemo(
    () => (data?.items ?? []).map(mapInvoice),
    [data?.items]
  )
  const pagination = data?.pagination ?? {}
  const totalRecords = Number(pagination.total ?? invoices.length)
  const totalPages = Math.max(
    1,
    Number(
      pagination.totalPages ??
        pagination.lastPage ??
        Math.ceil(totalRecords / pageSize) ??
        1
    )
  )
  const currentPage = Math.min(page, totalPages)
  const showingFrom =
    invoices.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const showingTo =
    invoices.length === 0 ? 0 : showingFrom + invoices.length - 1

  const handleSearch = (value) => {
    setSearch(value)
  }

  const handleResetFilters = () => {
    setSearch('')
    setPaymentStatus('')
    setInvoiceStatus('')
    setPage(1)
  }

  const hasActiveFilters = Boolean(
    search.trim() || paymentStatus || invoiceStatus
  )

  const handlePageSizeChange = (size) => {
    setPageSize(size)
    setPage(1)
  }

  const handleDownload = useCallback(async (invoice) => {
    if (downloadingIds.has(invoice.id)) return

    setDownloadingIds((currentIds) => {
      const nextIds = new Set(currentIds)
      nextIds.add(invoice.id)
      return nextIds
    })

    let downloadUrl
    let link

    try {
      const blob = await downloadInvoicePdf(invoice.id)
      downloadUrl = window.URL.createObjectURL(blob)
      link = document.createElement('a')
      link.href = downloadUrl
      link.download = `${invoice.invoiceNumber || 'invoice'}.pdf`
      document.body.appendChild(link)
      link.click()
    } catch (downloadError) {
      toast.error(downloadError.message || 'Failed to download invoice')
    } finally {
      link?.remove()
      if (downloadUrl) window.URL.revokeObjectURL(downloadUrl)
      setDownloadingIds((currentIds) => {
        const nextIds = new Set(currentIds)
        nextIds.delete(invoice.id)
        return nextIds
      })
    }
  }, [downloadingIds])

  const handlePreview = useCallback((invoice) => {
    setPreviewInvoice(invoice)
    setPreviewLoadingId(invoice.id)
  }, [])

  const handlePreviewClose = () => {
    setPreviewInvoice(null)
    setPreviewLoadingId(null)
  }

  const handlePreviewLoadingChange = useCallback(
    (isLoading) =>
      setPreviewLoadingId(isLoading ? previewInvoice?.id ?? null : null),
    [previewInvoice?.id]
  )

  const pageNumbers = Array.from(
    { length: Math.min(3, totalPages) },
    (_, index) => {
      if (totalPages <= 3) return index + 1
      if (currentPage <= 2) return index + 1
      if (currentPage >= totalPages - 1) return totalPages - 2 + index
      return currentPage - 1 + index
    }
  )

  const columns = useMemo(
    () =>
      getInvoiceColumns({
        currentPage,
        pageSize,
        onDownload: handleDownload,
        downloadingIds,
        onPreview: handlePreview,
        previewLoadingId,
        onAddPayment: setPaymentInvoice,
        openActionsInvoiceId,
        onActionsMenuChange: setOpenActionsInvoiceId,
        navigate,
      }),
    [
      currentPage,
      pageSize,
      handleDownload,
      handlePreview,
      previewLoadingId,
      setPaymentInvoice,
      openActionsInvoiceId,
      navigate,
    ]
  )

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Invoices</h1>
        <p className="mt-1 text-sm text-slate-500">Manage invoice records</p>
      </div>

      <div className="mb-4 flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap">
          <div className="relative min-w-0 flex-1 sm:min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search invoice number or customer..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20"
            />
          </div>
          <select
            aria-label="Payment Status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value)
              setPage(1)
            }}
            className="h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20 sm:w-auto sm:min-w-[160px]"
          >
            <option value="">All</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PARTIAL">Partial</option>
            <option value="PAID">Paid</option>
          </select>
          <select
            aria-label="Invoice Status"
            value={invoiceStatus}
            onChange={(event) => {
              setInvoiceStatus(event.target.value)
              setPage(1)
            }}
            className="h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20 sm:w-auto sm:min-w-[160px]"
          >
            <option value="">All</option>
            <option value="ISSUED">Issued</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-10 w-full rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:w-auto"
            >
              Reset
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => navigate('/invoices/new')}
          className="w-full shrink-0 rounded-xl bg-[#6c5ce7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6] lg:w-auto"
        >
          + Add Invoice
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
          <h2 className="text-lg font-bold text-slate-800">Invoice List</h2>
          <p className="mt-1 text-xs text-slate-500">View and manage invoices.</p>
        </div>

        <DataTable
          columns={columns}
          data={invoices}
          isLoading={isLoading}
          isError={isError}
          errorMessage={error?.message}
          emptyText="No invoices found"
          minWidth={1040}
          onRowClick={(invoice) => navigate(`/invoices/${invoice.id}`)}
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          showingFrom={showingFrom}
          showingTo={showingTo}
          totalRecords={totalRecords}
          pageNumbers={pageNumbers}
          isLoading={isLoading}
          onPageChange={setPage}
          pageSize={pageSize}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>

      {previewInvoice && (
        <InvoicePreviewModal
          invoice={previewInvoice}
          onClose={handlePreviewClose}
          onLoadingChange={handlePreviewLoadingChange}
        />
      )}
      {paymentInvoice && (
        <AddPaymentModal
          invoice={paymentInvoice}
          onClose={() => setPaymentInvoice(null)}
        />
      )}
    </div>
  )
}

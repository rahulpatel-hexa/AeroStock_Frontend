import DataTable from '../../components/common/DataTable'
import Pagination from '../../components/common/Pagination'
import { getCustomerColumns } from './customerColumns'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useCustomersPage, useUpdateCustomerStatus } from '../../hooks/useCustomers'
import { useAuthStore } from '../../store/authStore'

export default function Customers() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const canManageStatus = user?.role === 'COMPANY'
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const listParams = useMemo(() => {
    const params = { page, limit: pageSize }
    const q = search.trim()
    if (q) params.search = q
    return params
  }, [page, pageSize, search])

  const { data, isLoading, isError, error } = useCustomersPage(listParams)
  const {
    mutate: updateStatus,
    isPending: isStatusPending,
    variables: statusVariables,
  } = useUpdateCustomerStatus()

  const customers = data?.items ?? []
  const pagination = data?.pagination ?? {}
  const totalRecords = Number(pagination.total ?? customers.length)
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
  const showingFrom = customers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const showingTo = customers.length === 0 ? 0 : showingFrom + customers.length - 1

  const handleSearch = (value) => {
    setSearch(value)
    setPage(1)
  }

  const handlePageSizeChange = (size) => {
    setPageSize(size)
    setPage(1)
  }

  const pageNumbers = Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
    if (totalPages <= 3) return i + 1
    if (currentPage <= 2) return i + 1
    if (currentPage >= totalPages - 1) return totalPages - 2 + i
    return currentPage - 1 + i
  })

  const columns = useMemo(
    () =>
      getCustomerColumns({
        currentPage,
        pageSize,
        navigate,
        canManageStatus,
        updateStatus,
        isStatusPending,
        statusVariables,
      }),
    [
      currentPage,
      pageSize,
      navigate,
      canManageStatus,
      updateStatus,
      isStatusPending,
      statusVariables,
    ]
  )

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Customers</h1>
        <p className="mt-1 text-sm text-slate-500">Manage customer records</p>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search name, phone, or GSTIN..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20"
          />
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => navigate('/customers/new')}
            className="rounded-xl bg-[#6c5ce7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6]"
          >
            + Add Customer
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
          <h2 className="text-lg font-bold text-slate-800">Customer List</h2>
          <p className="mt-1 text-xs text-slate-500">View and manage customers.</p>
        </div>

        <DataTable
          columns={columns}
          data={customers}
          isLoading={isLoading}
          isError={isError}
          errorMessage={error?.message}
          emptyText="No customers found"
          onRowClick={(customer) => navigate(`/customers/${customer.id}`)}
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
    </div>
  )
}

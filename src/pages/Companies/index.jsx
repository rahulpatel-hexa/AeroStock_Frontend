import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import DataTable from '../../components/common/DataTable'
import Pagination from '../../components/common/Pagination'
import Modal from '../../components/common/Modal'
import { useCompaniesPage, useUpdateCompanyStatus } from '../../hooks/useCompanies'
import { getCompanyColumns } from './companyColumns'

export default function Companies() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [companyToDisable, setCompanyToDisable] = useState(null)

  const listParams = useMemo(() => {
    const params = { page, limit: pageSize }
    const query = search.trim()
    if (query) params.search = query
    return params
  }, [page, pageSize, search])

  const { data, isLoading, isError, error } = useCompaniesPage(listParams)
  const {
    mutate: updateStatus,
    isPending: isStatusPending,
    variables: statusVariables,
  } = useUpdateCompanyStatus()

  const companies = data?.items ?? []
  const pagination = data?.pagination ?? {}
  const totalRecords = Number(pagination.total ?? companies.length)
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
  const showingFrom = companies.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const showingTo = companies.length === 0 ? 0 : showingFrom + companies.length - 1

  const handleSearch = (value) => {
    setSearch(value)
    setPage(1)
  }

  const handlePageSizeChange = (size) => {
    setPageSize(size)
    setPage(1)
  }

  const pageNumbers = Array.from({ length: Math.min(3, totalPages) }, (_, index) => {
    if (totalPages <= 3) return index + 1
    if (currentPage <= 2) return index + 1
    if (currentPage >= totalPages - 1) return totalPages - 2 + index
    return currentPage - 1 + index
  })

  const handleStatusChange = useCallback(
    ({ id, isActive }) => {
      if (!isActive) {
        const company = companies.find((item) => item.id === id)
        setCompanyToDisable(company ?? { id, companyName: 'this company' })
        return
      }
      updateStatus({ id, isActive })
    },
    [companies, updateStatus]
  )

  const confirmDisable = () => {
    if (!companyToDisable) return
    updateStatus(
      { id: companyToDisable.id, isActive: false },
      {
        onSuccess: () => setCompanyToDisable(null),
        onError: () => setCompanyToDisable(null),
      }
    )
  }

  const columns = useMemo(
    () =>
      getCompanyColumns({
        navigate,
        updateStatus: handleStatusChange,
        isStatusPending,
        statusVariables,
      }),
    [navigate, handleStatusChange, isStatusPending, statusVariables]
  )

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Companies</h1>
        <p className="mt-1 text-sm text-slate-500">Manage company accounts</p>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search company, contact, email, or GSTIN..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20"
          />
        </div>
        <button
          type="button"
          onClick={() => navigate('/companies/new')}
          className="shrink-0 rounded-xl bg-[#6c5ce7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6]"
        >
          + Add Company
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
          <h2 className="text-lg font-bold text-slate-800">Company List</h2>
          <p className="mt-1 text-xs text-slate-500">View and manage companies.</p>
        </div>

        <DataTable
          columns={columns}
          data={companies}
          isLoading={isLoading}
          isError={isError}
          errorMessage={error?.message}
          emptyText="No companies found"
          onRowClick={(company) => navigate(`/companies/${company.id}`)}
          minWidth={1150}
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

      <Modal
        open={!!companyToDisable}
        title="Disable company"
        onClose={() => !isStatusPending && setCompanyToDisable(null)}
      >
        <p className="text-sm text-slate-600">
          Disable {companyToDisable?.companyName || 'this company'}? They will no longer be able to access the application.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setCompanyToDisable(null)}
            disabled={isStatusPending}
            className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmDisable}
            disabled={isStatusPending}
            className="rounded-lg bg-red-500 px-5 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60"
          >
            {isStatusPending ? 'Disabling...' : 'Disable'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

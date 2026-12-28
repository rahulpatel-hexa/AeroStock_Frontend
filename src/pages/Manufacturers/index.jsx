import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import DataTable from '../../components/common/DataTable'
import Modal from '../../components/common/Modal'
import Pagination from '../../components/common/Pagination'
import {
  useCreateManufacturer,
  useManufacturers,
  useUpdateManufacturer,
  useUpdateManufacturerStatus,
} from '../../hooks/useManufacturers'
import ManufacturerFormModal from './ManufacturerFormModal'
import { getManufacturerColumns } from './manufacturerColumns'
import { useAuthStore } from '../../store/authStore'

export default function Manufacturers() {
  const user = useAuthStore((s) => s.user)
  const canManageStatus = user?.role === 'COMPANY'
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [formModal, setFormModal] = useState(null)
  const [deactivationItem, setDeactivationItem] = useState(null)

  const listParams = useMemo(() => {
    const params = { page, limit: pageSize }
    const query = search.trim()
    if (query) params.search = query
    return params
  }, [page, pageSize, search])

  const { data, isLoading, isError, error } = useManufacturers(listParams)
  const manufacturers = data?.items ?? []

  const pagination = data?.pagination ?? {}
  const totalRecords = Number(pagination.total ?? manufacturers.length)
  const totalPages = Math.max(
    1,
    Number(pagination.totalPages ?? Math.ceil(totalRecords / pageSize) ?? 1)
  )
  const currentPage = Math.min(page, totalPages)
  const showingFrom = manufacturers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const showingTo = manufacturers.length === 0 ? 0 : showingFrom + manufacturers.length - 1

  const createMutation = useCreateManufacturer()
  const updateMutation = useUpdateManufacturer()
  const {
    mutate: updateStatus,
    isPending: isStatusPending,
    variables: statusVariables,
  } = useUpdateManufacturerStatus()

  const pageNumbers = Array.from({ length: Math.min(3, totalPages) }, (_, index) => {
    if (totalPages <= 3) return index + 1
    if (currentPage <= 2) return index + 1
    if (currentPage >= totalPages - 1) return totalPages - 2 + index
    return currentPage - 1 + index
  })

  const handleSearch = (value) => {
    setSearch(value)
    setPage(1)
  }

  const handleSubmit = ({ name }, setError) => {
    const onError = (mutationError) => {
      setError('name', {
        type: 'server',
        message: mutationError.message || 'Unable to save manufacturer',
      })
    }
    const options = { onSuccess: () => setFormModal(null), onError }

    if (formModal.mode === 'add') {
      createMutation.mutate({ name }, options)
    } else {
      updateMutation.mutate({ id: formModal.item.id, name }, options)
    }
  }

  const columns = useMemo(
    () =>
      getManufacturerColumns({
        updateStatus,
        isStatusPending,
        statusVariables,
        canManageStatus,
        onDeactivate: setDeactivationItem,
        onEdit: (manufacturer) => setFormModal({ mode: 'edit', item: manufacturer }),
      }),
    [updateStatus, isStatusPending, statusVariables, canManageStatus]
  )

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Manufacturers</h1>
        <p className="mt-1 text-sm text-slate-500">Manage inventory manufacturers</p>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search manufacturer name..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20"
          />
        </div>
        <button
          type="button"
          onClick={() => setFormModal({ mode: 'add' })}
          className="shrink-0 rounded-xl bg-[#6c5ce7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6]"
        >
          + Add Manufacturer
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
          <h2 className="text-lg font-bold text-slate-800">Manufacturer List</h2>
          <p className="mt-1 text-xs text-slate-500">View and manage manufacturers.</p>
        </div>

        <DataTable
          columns={columns}
          data={manufacturers}
          isLoading={isLoading}
          isError={isError}
          errorMessage={error?.message}
          emptyText="No manufacturers found"
          minWidth={600}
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
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      </div>

      <ManufacturerFormModal
        open={!!formModal}
        title={formModal?.mode === 'edit' ? 'Edit Manufacturer' : 'Add Manufacturer'}
        initialName={formModal?.item?.name ?? ''}
        isPending={createMutation.isPending || updateMutation.isPending}
        onClose={() => setFormModal(null)}
        onSubmit={handleSubmit}
      />

      <Modal
        open={!!deactivationItem}
        title="Deactivate Manufacturer"
        onClose={() => setDeactivationItem(null)}
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to deactivate "{deactivationItem?.name}"?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setDeactivationItem(null)}
            className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isStatusPending}
            onClick={() => {
              updateStatus(
                { id: deactivationItem.id, isActive: false },
                { onSuccess: () => setDeactivationItem(null) }
              )
            }}
            className="rounded-lg bg-red-500 px-5 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60"
          >
            {isStatusPending ? 'Updating...' : 'Deactivate'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Info,
  Package,
  PackagePlus,
  Pencil,
  Warehouse,
} from 'lucide-react'
import DataTable from '../../components/common/DataTable'
import Pagination from '../../components/common/Pagination'
import { useInventoryItem, useItemStockMovements } from '../../hooks/useInventory'
import {
  getItemStockHistoryColumns,
  movementLabel,
} from '../StockHistory/stockHistoryColumns'

const HISTORY_PAGE_SIZE = 10

const dash = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const formatMoney = (value, currency) => {
  if (value === null || value === undefined || value === '') return '—'
  const amount = Number(value)
  if (Number.isNaN(amount)) return dash(value)
  return `${currency || 'USD'} ${amount.toFixed(2)}`
}

const formatDate = (value) => {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return dash(value)
  return d.toLocaleDateString()
}

const labelName = (entity, id) => {
  if (entity?.name) return entity.name
  return dash(id)
}

function DetailRow({ label, children }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-1 border-t border-slate-200 py-2.5 sm:grid-cols-[minmax(0,0.38fr)_minmax(0,0.62fr)] sm:gap-4">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="break-words text-sm font-medium text-slate-900">{children}</p>
    </div>
  )
}

export default function ViewItem() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [historyPage, setHistoryPage] = useState(1)
  const { data: item, isLoading, isError, error } = useInventoryItem(id)
  const {
    data: movementData,
    isLoading: movementsLoading,
    isError: movementsError,
    error: movementsErr,
  } = useItemStockMovements(id, { page: historyPage, limit: HISTORY_PAGE_SIZE })

  if (isLoading) {
    return <p className="py-8 text-center text-sm text-slate-500">Loading item…</p>
  }

  if (isError) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-red-500">{error?.message || 'Failed to load item'}</p>
        <button
          type="button"
          onClick={() => navigate('/inventory')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Inventory
        </button>
      </div>
    )
  }

  if (!item) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-slate-500">Item not found</p>
        <button
          type="button"
          onClick={() => navigate('/inventory')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Inventory
        </button>
      </div>
    )
  }

  const attachments = item.attachments ?? []
  const movements = movementData?.items ?? []
  const movementRows = movements.map((movement) => ({
    ...movement,
    date: movement.transactionDate || movement.createdAt,
    movement: movementLabel(movement.movementType),
    quantity: Number(movement.quantityChange ?? 0),
    reference:
      [movement.invoiceNumber, movement.reason, movement.notes]
        .filter(Boolean)
        .join(' · ') || '—',
  }))
  const movementPagination = movementData?.pagination ?? {}
  const movementTotal = Number(movementPagination.total ?? movementRows.length)
  const movementTotalPages = Math.max(
    1,
    Number(
      movementPagination.totalPages ??
        Math.ceil(movementTotal / HISTORY_PAGE_SIZE) ??
        1
    )
  )
  const movementCurrentPage = Math.min(historyPage, movementTotalPages)
  const movementShowingFrom =
    movementRows.length === 0
      ? 0
      : (movementCurrentPage - 1) * HISTORY_PAGE_SIZE + 1
  const movementShowingTo =
    movementRows.length === 0
      ? 0
      : movementShowingFrom + movementRows.length - 1
  const movementPageNumbers = Array.from(
    { length: Math.min(3, movementTotalPages) },
    (_, index) => {
      if (movementTotalPages <= 3) return index + 1
      if (movementCurrentPage <= 2) return index + 1
      if (movementCurrentPage >= movementTotalPages - 1) {
        return movementTotalPages - 2 + index
      }
      return movementCurrentPage - 1 + index
    }
  )
  const movementColumns = getItemStockHistoryColumns({
    currentPage: movementCurrentPage,
    pageSize: HISTORY_PAGE_SIZE,
  })
  const quantityOnHand = Number(item.quantityOnHand ?? 0)
  const quantityReserved = Number(item.quantityReserved ?? 0)
  const itemStatus =
    quantityOnHand <= 0 && quantityReserved <= 0
      ? 'Sold'
      : quantityReserved > 0
        ? 'Reserved'
        : 'Available'
  const statusClass =
    itemStatus === 'Available'
      ? 'bg-emerald-50 text-emerald-700'
      : itemStatus === 'Reserved'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-rose-50 text-rose-700'

  return (
    <div className="space-y-5">
      <Link
        to="/inventory"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6c5ce7] hover:text-[#5b4bd6]"
      >
        <ArrowLeft className="size-4" />
        Back to Inventory
      </Link>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Item Details</h1>
          <p className="mt-1 text-sm text-slate-500">
            View inventory record and stock information
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate(`/inventory/${item.id}/edit`)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Pencil className="size-4" />
            Edit Item
          </button>
          <button
            type="button"
            onClick={() => navigate(`/inventory/log-stock?itemId=${item.id}`)}
            disabled={!item.isActive}
            title={!item.isActive ? 'Reactivate this item to record stock.' : undefined}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#6c5ce7] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PackagePlus className="size-4" />
            Log Stock
          </button>
        </div>
        {/* <button
          type="button"
          onClick={() => navigate('/inventory')}
          className="rounded-lg border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Back
        </button> */}
      </header>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-center sm:p-6">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-violet-50 sm:size-24">
              <div className="flex size-14 items-center justify-center rounded-xl bg-white text-[#6c5ce7] shadow-sm sm:size-16">
                <Package className="size-8 sm:size-9" strokeWidth={1.8} />
              </div>
            </div>
            <div className="min-w-0">
              <h2 className="break-words text-lg font-bold text-slate-900 sm:text-2xl">
                {item.description || item.inventoryCode || `Item #${item.id}`}
              </h2>
              <p className="mt-1 break-words text-sm text-slate-500">
                Inventory ID: {dash(item.inventoryCode)}
              </p>
              <span
                className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusClass}`}
              >
                <CheckCircle2 className="size-3.5" />
                {itemStatus}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 border-t border-slate-200 pt-4 sm:min-w-[38%] sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
            <Warehouse className="size-8 shrink-0 text-slate-400 sm:size-10" strokeWidth={1.8} />
            <p className="text-xl font-bold text-slate-900 sm:text-2xl">
              {quantityOnHand.toLocaleString()} {quantityOnHand === 1 ? 'unit' : 'units'} in stock
              {quantityReserved > 0 && (
                <span className="mt-1 block text-sm font-normal text-slate-500">
                  {quantityReserved.toLocaleString()} {quantityReserved === 1 ? 'unit' : 'units'} reserved
                </span>
              )}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.95fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h3 className="mb-2 flex items-center gap-3 text-base font-bold text-slate-900">
            <Info className="size-5 shrink-0" />
            Item Information
          </h3>
          <DetailRow label="Category">{labelName(item.category, item.categoryId)}</DetailRow>
          <DetailRow label="Part Number">{dash(item.partNumber)}</DetailRow>
          {String(item.trackingType).toUpperCase() === 'SERIALIZED' && (
            <DetailRow label="Serial Number">{dash(item.serialNumber)}</DetailRow>
          )}
          <DetailRow label="Subcategory">
            {labelName(item.subcategory ?? item.subCategory, item.subcategoryId)}
          </DetailRow>
          <DetailRow label="Quantity On Hand">{dash(item.quantityOnHand)}</DetailRow>
          <DetailRow label="Unit Price">{formatMoney(item.purchasePrice, item.currency)}</DetailRow>
          <DetailRow label="Currency">{dash(item.currency)}</DetailRow>
          <DetailRow label="Notes">{dash(item.notes ?? item.note)}</DetailRow>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h3 className="mb-2 flex items-center gap-3 text-base font-bold text-slate-900">
            <BarChart3 className="size-5 shrink-0" />
            Stock Details
          </h3>
          <DetailRow label="Manufacturer">
            {labelName(item.manufacturer, item.manufacturerId)}
          </DetailRow>
          <DetailRow label="Condition">{dash(item.conditionValue)}</DetailRow>
          <DetailRow label="Tracking Type">{dash(item.trackingType)}</DetailRow>
          <DetailRow label="Quantity Reserved">{dash(item.quantityReserved)}</DetailRow>
          <DetailRow label="Selling Price">{formatMoney(item.askingPrice, item.currency)}</DetailRow>
          <DetailRow label="Purchase Date">{formatDate(item.purchaseDate)}</DetailRow>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="px-4 py-4 sm:px-5">
          <h3 className="text-base font-bold text-slate-900">Stock History</h3>
          <p className="mt-1 text-sm text-slate-500">
            Stock movements recorded for this item
          </p>
        </div>
        <DataTable
          columns={movementColumns}
          data={movementRows}
          isLoading={movementsLoading}
          isError={movementsError}
          errorMessage={movementsErr?.message || 'Failed to load stock history'}
          emptyText="No stock movements found for this item"
          minWidth={850}
          onRowClick={(movement) => navigate(`/stock-history/${movement.id}`)}
        />
        <Pagination
          currentPage={movementCurrentPage}
          totalPages={movementTotalPages}
          showingFrom={movementShowingFrom}
          showingTo={movementShowingTo}
          totalRecords={movementTotal}
          pageNumbers={movementPageNumbers}
          isLoading={movementsLoading}
          onPageChange={setHistoryPage}
          pageSize={HISTORY_PAGE_SIZE}
        />
      </section>

      {attachments.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white px-4 py-5 shadow-sm sm:px-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900">Attachments</h3>
          <ul className="space-y-2">
            {attachments.map((file, index) => {
              const key = file.id ?? file.storageKey ?? index
              const name = file.fileName ?? file.name ?? `Attachment ${index + 1}`
              const href = file.url ?? file.storageKey
              return (
                <li key={key} className="text-sm text-slate-700">
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#6c5ce7] hover:underline"
                    >
                      {name}
                    </a>
                  ) : (
                    name
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

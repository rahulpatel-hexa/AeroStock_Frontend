import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useStockMovement } from '../../hooks/useInventory'
import { formatMovementDate, movementLabel } from './stockHistoryColumns'

const dash = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const formatMoney = (value, currency) => {
  if (value === null || value === undefined || value === '') return '—'
  const amount = Number(value)
  if (!Number.isFinite(amount)) return dash(value)
  return `${currency || 'USD'} ${amount.toFixed(2)}`
}

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-medium text-slate-500">{label}</p>
      <p className="break-words text-sm font-semibold text-slate-800">{children}</p>
    </div>
  )
}

export default function ViewMovement() {
  const { movementId } = useParams()
  const navigate = useNavigate()
  const {
    data: movement,
    isLoading,
    isError,
    error,
  } = useStockMovement(movementId)

  if (isLoading) {
    return <p className="py-8 text-center text-sm text-slate-500">Loading movement…</p>
  }

  if (isError) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-red-500">
          {error?.message || 'Failed to load stock movement'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/stock-history')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Stock History
        </button>
      </div>
    )
  }

  if (!movement) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-slate-500">Stock movement not found</p>
        <button
          type="button"
          onClick={() => navigate('/stock-history')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Stock History
        </button>
      </div>
    )
  }

  const itemName =
    movement.inventoryItem?.description ||
    movement.inventoryItem?.inventoryCode ||
    `Item #${movement.inventoryItemId}`

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6c5ce7] hover:text-[#5b4bd6]"
      >
        <ArrowLeft className="size-4" />
        Back to Stock History
      </button>

      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800">
          Stock Movement Details
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review the recorded transaction and stock balance
        </p>
      </header>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Movement #{dash(movement.id)}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {formatMovementDate(movement.transactionDate || movement.createdAt)}
            </p>
          </div>
          <span className="w-fit rounded-full bg-violet-50 px-3 py-1 text-sm font-semibold text-violet-700">
            {movementLabel(movement.movementType)}
          </span>
        </div>

        <div className="border-t border-slate-200 px-4 py-5 sm:px-6">
          <h3 className="mb-5 text-sm font-bold text-slate-900">
            Movement Information
          </h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailField label="Inventory Item">
              {movement.inventoryItem ? (
                <Link
                  to={`/inventory/${movement.inventoryItemId}`}
                  className="inline-flex items-center gap-1 text-[#6c5ce7] hover:underline"
                >
                  {itemName}
                  <ArrowUpRight className="size-3.5 shrink-0" />
                </Link>
              ) : (
                itemName
              )}
            </DetailField>
            <DetailField label="Inventory ID">
              {dash(movement.inventoryItem?.inventoryCode)}
            </DetailField>
            <DetailField label="Movement Type">
              {movementLabel(movement.movementType)}
            </DetailField>
            <DetailField label="Date">
              {formatMovementDate(movement.transactionDate || movement.createdAt)}
            </DetailField>
            <DetailField label="Quantity Change">
              {dash(movement.quantityChange)}
            </DetailField>
            <DetailField label="Unit Price">
              {formatMoney(movement.unitPrice, movement.currency)}
            </DetailField>
            <DetailField label="Stock Before">
              {dash(movement.quantityBefore)}
            </DetailField>
            <DetailField label="Stock After">
              {dash(movement.quantityAfter)}
            </DetailField>
            <DetailField label="Reserved Before">
              {dash(movement.quantityReservedBefore)}
            </DetailField>
            <DetailField label="Reserved After">
              {dash(movement.quantityReservedAfter)}
            </DetailField>
            <DetailField label="Invoice Number">
              {dash(movement.invoiceNumber)}
            </DetailField>
            <DetailField label="Buyer">
              {dash(movement.buyerName)}
            </DetailField>
            <DetailField label="Reason">{dash(movement.reason)}</DetailField>
            <DetailField label="Recorded By">
              {dash(movement.createdByUser?.name)}
            </DetailField>
            <DetailField label="Recorded At">
              {formatMovementDate(movement.createdAt)}
            </DetailField>
          </div>
          {movement.notes && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              <DetailField label="Notes">{movement.notes}</DetailField>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

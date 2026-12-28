import { Pencil } from 'lucide-react'

export function getManufacturerColumns({
  updateStatus,
  isStatusPending,
  statusVariables,
  canManageStatus,
  onDeactivate,
  onEdit,
}) {
  return [
    {
      header: 'Name',
      accessorKey: 'name',
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-800">{getValue()}</span>
      ),
    },
    ...(canManageStatus
      ? [
        {
          header: 'Status',
          size: 100,
          meta: { align: 'right', stopRowClick: true, noTruncate: true },
          cell: ({ row }) => {
            const manufacturer = row.original
            const updating = isStatusPending && statusVariables?.id === manufacturer.id
            return (
              <label
                className={`inline-flex items-center ${updating ? 'cursor-wait opacity-60' : 'cursor-pointer'
                  }`}
              >
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={!!manufacturer.isActive}
                  disabled={updating}
                  onChange={(event) => {
                    if (event.target.checked) {
                      updateStatus({ id: manufacturer.id, isActive: true })
                    } else {
                      onDeactivate(manufacturer)
                    }
                  }}
                />
                <span className="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-emerald-500 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
              </label>
            )
          },
        },
      ]
      : []),
    {
      header: 'Actions',
      size: 110,
      meta: { align: 'right', stopRowClick: true, noTruncate: true, isActions: true },
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => onEdit(row.original)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#6c5ce7]"
        >
          <Pencil size={15} /> Edit
        </button>
      ),
    },
  ]
}

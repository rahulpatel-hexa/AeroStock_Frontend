import { Eye, Pencil } from 'lucide-react'

export function getCustomerColumns({ currentPage, pageSize, navigate }) {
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
      header: 'Name',
      accessorKey: 'name',
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-800">{getValue() || '—'}</span>
      ),
    },
    {
      header: 'Phone',
      accessorKey: 'phone',
      cell: ({ getValue }) => (
        <span className="text-slate-600">{getValue() || '—'}</span>
      ),
    },
    {
      header: 'GSTIN',
      accessorKey: 'gstin',
      cell: ({ getValue }) => (
        <span className="text-slate-600">{getValue() || '—'}</span>
      ),
    },
    {
      header: 'Actions',
      size: 150,
      meta: { align: 'right', stopRowClick: true, noTruncate: true, isActions: true },
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={() => navigate(`/customers/${row.original.id}/edit`)}
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#6c5ce7]"
          >
            <Pencil size={15} /> Edit
          </button>
          <button
            type="button"
            onClick={() => navigate(`/customers/${row.original.id}`)}
            className="flex items-center gap-1.5 text-sm font-semibold text-[#6c5ce7] hover:text-[#5a4bd1]"
          >
            <Eye size={15} /> View
          </button>
        </div>
      ),
    },
  ]
}

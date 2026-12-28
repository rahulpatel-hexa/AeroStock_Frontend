import { useState } from 'react'
import { Eye, Pencil } from 'lucide-react'

function getNameInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : parts[0][0].toUpperCase()
}

function CompanyLogo({ company }) {
  const [failedImageUrl, setFailedImageUrl] = useState(null)
  const imageUrl = company.logoUrl

  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#e9e6fb] text-xs font-semibold text-[#6c5ce7]">
      {imageUrl && failedImageUrl !== imageUrl ? (
        <img
          src={imageUrl}
          alt={`${company.companyName || company.name} logo`}
          className="size-full object-cover"
          onError={() => setFailedImageUrl(imageUrl)}
        />
      ) : (
        getNameInitials(company.companyName || company.name)
      )}
    </span>
  )
}

export function getCompanyColumns({
  navigate,
  updateStatus,
  isStatusPending,
  statusVariables,
}) {
  return [
    {
      header: 'Logo',
      size: 72,
      meta: { noTruncate: true },
      cell: ({ row }) => <CompanyLogo company={row.original} />,
    },
    {
      header: 'Company Name',
      accessorKey: 'companyName',
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-800">{getValue() || '—'}</span>
      ),
    },
    {
      header: 'Contact Person Name',
      accessorKey: 'name',
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-800">{getValue() || '—'}</span>
      ),
    },
    {
      header: 'Email',
      accessorKey: 'email',
      cell: ({ getValue }) => <span className="text-slate-600">{getValue() || '—'}</span>,
    },
    {
      header: 'Phone',
      accessorKey: 'phone',
      cell: ({ getValue }) => <span className="text-slate-600">{getValue() || '—'}</span>,
    },
    {
      header: 'GSTIN',
      accessorKey: 'gstin',
      cell: ({ getValue }) => <span className="text-slate-600">{getValue() || '—'}</span>,
    },
    {
      header: 'Pincode',
      accessorKey: 'pincode',
      cell: ({ getValue }) => <span className="text-slate-600">{getValue() || '—'}</span>,
    },
    {
      header: 'Status',
      size: 80,
      meta: { align: 'right', stopRowClick: true, noTruncate: true },
      cell: ({ row }) => {
        const company = row.original
        const updating = isStatusPending && statusVariables?.id === company.id
        return (
          <label className={`inline-flex items-center ${updating ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              className="peer sr-only"
              checked={!!company.isActive}
              disabled={updating}
              onChange={(event) =>
                updateStatus({ id: company.id, isActive: event.target.checked })
              }
              aria-label={`${company.companyName || company.name} active status`}
            />
            <span className="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-emerald-500 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
          </label>
        )
      },
    },
    {
      header: 'Actions',
      size: 150,
      meta: { align: 'right', stopRowClick: true, noTruncate: true, isActions: true },
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={() => navigate(`/companies/${row.original.id}`)}
            className="flex items-center gap-1.5 text-sm font-semibold text-[#6c5ce7] hover:text-[#5a4bd1]"
          >
            <Eye size={15} /> View
          </button>
          <button
            type="button"
            onClick={() => navigate(`/companies/${row.original.id}/edit`)}
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#6c5ce7]"
          >
            <Pencil size={15} /> Edit
          </button>
        </div>
      ),
    },
  ]
}

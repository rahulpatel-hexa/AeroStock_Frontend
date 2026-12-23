import { useState } from 'react'
import { ArrowLeft, Pencil } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useCompany } from '../../hooks/useCompanies'

function getNameInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : parts[0][0].toUpperCase()
}

function CompanyLogo({ company }) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <div className="flex size-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-3xl font-semibold text-[#6c5ce7]">
      {company.logoUrl && !imageFailed ? (
        <img
          src={company.logoUrl}
          alt={`${company.companyName || company.name} logo`}
          className="size-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        getNameInitials(company.companyName || company.name)
      )}
    </div>
  )
}

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-medium text-slate-500">{label}</p>
      <p className="break-words text-sm font-semibold text-slate-800">{children}</p>
    </div>
  )
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export default function ViewCompany() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: company, isLoading, isError, error } = useCompany(id)

  if (isLoading) {
    return <p className="py-8 text-center text-sm text-slate-500">Loading company…</p>
  }

  if (isError) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-red-500">{error?.message || 'Failed to load company'}</p>
        <button
          type="button"
          onClick={() => navigate('/companies')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Companies
        </button>
      </div>
    )
  }

  if (!company) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-slate-500">Company not found</p>
        <button
          type="button"
          onClick={() => navigate('/companies')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Companies
        </button>
      </div>
    )
  }

  const status = company.isActive ? 'Active' : 'Inactive'
  const statusClass = company.isActive
    ? 'bg-emerald-50 text-emerald-700'
    : 'bg-slate-100 text-slate-600'

  return (
    <div className="space-y-5">
      <Link
        to="/companies"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6c5ce7] hover:text-[#5b4bd6]"
      >
        <ArrowLeft className="size-4" />
        Back to Companies
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Company Details</h1>
          <p className="mt-1 text-sm text-slate-500">View company information</p>
        </div>
        <button
          type="button"
          onClick={() => navigate(`/companies/${id}/edit`)}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <Pencil className="size-4" />
          Edit Company
        </button>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-start sm:p-7">
          <CompanyLogo company={company} />
          <div className="min-w-0 flex-1 pt-1">
            <h2 className="break-words text-xl font-bold text-slate-800 sm:text-2xl">
              {company.companyName || '—'}
            </h2>
            <p className="mt-1 break-words text-sm text-slate-500">{company.email || '—'}</p>
            <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusClass}`}>
              {status}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-5 sm:px-7 sm:py-6">
          <h3 className="mb-5 text-sm font-bold text-slate-800">Company Information</h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <DetailField label="Company Name">{company.companyName || '—'}</DetailField>
            <DetailField label="Contact Person Name">{company.name || '—'}</DetailField>
            <DetailField label="Email">{company.email || '—'}</DetailField>
            <DetailField label="Phone">{company.phone || '—'}</DetailField>
            <DetailField label="GSTIN">{company.gstin || '—'}</DetailField>
            <DetailField label="Pincode">{company.pincode || '—'}</DetailField>
            <DetailField label="Status">{status}</DetailField>
            <DetailField label="Created">{formatDate(company.createdAt)}</DetailField>
            <DetailField label="Address">{company.address || '—'}</DetailField>
          </div>
        </div>
      </section>
    </div>
  )
}

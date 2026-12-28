import { ArrowLeft, Pencil } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useCustomer } from '../../hooks/useCustomers'

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-medium text-slate-500">{label}</p>
      <p className="break-words text-sm font-semibold text-slate-800">{children}</p>
    </div>
  )
}

export default function ViewCustomer() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: customer, isLoading, isError, error } = useCustomer(id)

  if (isLoading) {
    return <p className="py-8 text-center text-sm text-slate-500">Loading customer…</p>
  }

  if (isError) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-red-500">{error?.message || 'Failed to load customer'}</p>
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Customers
        </button>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-slate-500">Customer not found</p>
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="mt-4 text-sm font-semibold text-[#6c5ce7] hover:underline"
        >
          Back to Customers
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <Link
        to="/customers"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6c5ce7] hover:text-[#5b4bd6]"
      >
        <ArrowLeft className="size-4" />
        Back to Customers
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Customer Details</h1>
          <p className="mt-1 text-sm text-slate-500">View customer information</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate(`/customers/${id}/edit`)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Pencil className="size-4" />
            Edit Customer
          </button>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="p-5 sm:p-7">
          <h2 className="break-words text-xl font-bold text-slate-800 sm:text-2xl">
            {customer.name || '—'}
          </h2>
          <p className="mt-1 break-words text-sm text-slate-500">
            {customer.phone || 'No phone on file'}
          </p>
        </div>

        <div className="border-t border-slate-200 px-5 py-5 sm:px-7 sm:py-6">
          <h3 className="mb-5 text-sm font-bold text-slate-800">Customer Information</h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <DetailField label="Name">{customer.name || '—'}</DetailField>
            <DetailField label="Phone">{customer.phone || '—'}</DetailField>
            <DetailField label="GSTIN">{customer.gstin || '—'}</DetailField>
            <DetailField label="Address">{customer.address || '—'}</DetailField>
          </div>
        </div>
      </section>
    </div>
  )
}

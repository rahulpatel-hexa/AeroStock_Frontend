import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import FormField from '../../components/common/FormField'
import { useCustomer, useUpdateCustomer } from '../../hooks/useCustomers'
import { editCustomerSchema } from '../../schemas/customerSchema'
import { inputClass } from '../../utils/helpers'

export default function EditCustomer() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: customer, isLoading, isError, error } = useCustomer(id)
  const { mutate: updateCustomer, isPending } = useUpdateCustomer()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(editCustomerSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      gstin: '',
    },
  })

  useEffect(() => {
    if (customer) {
      reset({
        name: customer.name ?? '',
        phone: customer.phone ?? '',
        address: customer.address ?? '',
        gstin: customer.gstin ?? '',
      })
    }
  }, [customer, reset])

  const onSubmit = (values) => {
    updateCustomer(
      {
        id,
        name: values.name,
        phone: values.phone?.trim() || undefined,
        address: values.address?.trim() || undefined,
        gstin: values.gstin?.trim() ? values.gstin.trim().toUpperCase() : undefined,
      },
      { onSuccess: () => navigate('/customers') }
    )
  }

  if (isLoading) {
    return <p className="py-8 text-center text-sm text-slate-500">Loading...</p>
  }

  if (isError) {
    return <p className="py-8 text-center text-sm text-red-500">{error.message}</p>
  }

  if (!customer) {
    return <p className="py-8 text-center text-sm text-slate-500">Customer not found</p>
  }

  return (
    <div>
      <Link
        to="/customers"
        className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-[#6c5ce7]"
      >
        <ArrowLeft size={16} /> Back to Customers
      </Link>

      <h1 className="text-2xl font-bold text-slate-800">Edit Customer</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">Update the details of this customer</p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="mb-4 text-lg font-bold text-slate-800">Customer Information</h2>

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          <FormField label="Name" required error={errors.name}>
            <input
              placeholder="Acme Aviation Pvt Ltd"
              className={inputClass(errors.name)}
              {...register('name')}
            />
          </FormField>

          <FormField label="Phone" error={errors.phone}>
            <input
              type="tel"
              placeholder="+91 98765 43210"
              className={inputClass(errors.phone)}
              {...register('phone')}
            />
          </FormField>

          <FormField label="GSTIN" error={errors.gstin}>
            <input
              placeholder="22AAAAA0000A1Z5"
              className={inputClass(errors.gstin)}
              {...register('gstin')}
            />
          </FormField>

          <FormField label="Address" error={errors.address} className="md:col-span-2">
            <textarea
              rows={3}
              placeholder="Street, city, state, PIN"
              className={inputClass(errors.address)}
              {...register('address')}
            />
          </FormField>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/customers')}
            className="rounded-lg border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-[#6c5ce7] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? 'Updating...' : 'Update Customer'}
          </button>
        </div>
      </form>
    </div>
  )
}

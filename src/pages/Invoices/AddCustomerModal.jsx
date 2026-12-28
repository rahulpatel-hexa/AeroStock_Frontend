import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import Modal from '../../components/common/Modal'
import FormField from '../../components/common/FormField'
import { useCreateCustomer } from '../../hooks/useCustomers'
import { inputClass } from '../../utils/helpers'

const addCustomerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
})

export default function AddCustomerModal({ open, onClose, onCreated }) {
  const createCustomer = useCreateCustomer({ showSuccessToast: false })
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(addCustomerSchema),
    defaultValues: { name: '' },
  })

  const handleClose = () => {
    if (!createCustomer.isPending) {
      onClose()
    }
  }

  useEffect(() => {
    if (open) {
      reset({ name: '' })
    }
  }, [open, reset])

  const onSubmit = async ({ name }) => {
    try {
      const newCustomer = await createCustomer.mutateAsync({ name })
      await onCreated(newCustomer)
    } catch {
      return
    }
  }

  return (
    <Modal open={open} title="Add Customer/Party" onClose={handleClose}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormField label="Name" required error={errors.name}>
          <input
            autoFocus
            placeholder="Enter customer or party name"
            className={inputClass(errors.name)}
            {...register('name')}
          />
        </FormField>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={createCustomer.isPending}
            className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createCustomer.isPending}
            className="rounded-lg bg-[#6c5ce7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {createCustomer.isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

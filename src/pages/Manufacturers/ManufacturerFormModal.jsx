import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Modal from '../../components/common/Modal'
import FormField from '../../components/common/FormField'
import { manufacturerSchema } from '../../schemas/manufacturerSchema'
import { inputClass } from '../../utils/helpers'

export default function ManufacturerFormModal({
  open,
  title,
  initialName = '',
  isPending,
  onClose,
  onSubmit,
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(manufacturerSchema),
    defaultValues: { name: '' },
  })

  useEffect(() => {
    if (open) reset({ name: initialName })
  }, [open, initialName, reset])

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <form
        onSubmit={handleSubmit((values) => onSubmit(values, setError))}
        noValidate
        className="space-y-5"
      >
        <FormField label="Manufacturer Name" required error={errors.name}>
          <input
            autoFocus
            maxLength={200}
            placeholder="Enter manufacturer name"
            className={inputClass(errors.name)}
            {...register('name')}
          />
        </FormField>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-[#6c5ce7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:opacity-60"
          >
            {isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

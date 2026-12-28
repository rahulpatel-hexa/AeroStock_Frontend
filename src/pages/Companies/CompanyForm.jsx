import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Eye, EyeOff, ImagePlus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import FormField from '../../components/common/FormField'
import { inputClass } from '../../utils/helpers'

const MAX_LOGO_SIZE = 2 * 1024 * 1024
const LOGO_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])

const getServerFieldErrors = (error) => {
  const responseData = error?.response?.data?.data
  const fieldErrors =
    responseData?.fieldErrors ??
    responseData?.errors ??
    responseData?.validationErrors ??
    responseData

  if (!fieldErrors || typeof fieldErrors !== 'object') {
    const message = error?.message?.toLowerCase() ?? ''
    if (message.includes('company name')) return { companyName: error.message }
    if (message.includes('email')) return { email: error.message }
    if (message.includes('gstin')) return { gstin: error.message }
    if (message.includes('phone')) return { phone: error.message }
    if (message.includes('pincode')) return { pincode: error.message }
    return {}
  }

  const mappedErrors = Object.fromEntries(
    Object.entries(fieldErrors)
      .filter(([field]) =>
        ['companyName', 'name', 'email', 'password', 'gstin', 'phone', 'address', 'pincode', 'logo'].includes(field)
      )
      .map(([field, value]) => [
        field,
        typeof value === 'string' ? value : value?.message || String(value),
      ])
  )

  if (Object.keys(mappedErrors).length > 0) return mappedErrors

  const message = error?.message?.toLowerCase() ?? ''
  if (message.includes('company name')) return { companyName: error.message }
  if (message.includes('email')) return { email: error.message }
  if (message.includes('gstin')) return { gstin: error.message }
  if (message.includes('phone')) return { phone: error.message }
  if (message.includes('pincode')) return { pincode: error.message }
  return {}
}

export default function CompanyForm({
  mode,
  initialValues,
  existingLogoUrl,
  serverError,
  isPending,
  onSubmit,
  onCancel,
  schema,
}) {
  const logoInputRef = useRef(null)
  const [logo, setLogo] = useState(null)
  const [logoError, setLogoError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [removeLogo, setRemoveLogo] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  })

  useEffect(() => {
    reset(initialValues)
  }, [initialValues, reset])

  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    const fieldErrors = getServerFieldErrors(serverError)
    Object.entries(fieldErrors).forEach(([field, message]) => {
      setError(field, { type: 'server', message })
    })
  }, [serverError, setError])

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!LOGO_TYPES.has(file.type)) {
      setLogo(null)
      setPreviewUrl('')
      setLogoError('Choose a PNG, JPG, JPEG, or WebP image.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_LOGO_SIZE) {
      setLogo(null)
      setPreviewUrl('')
      setLogoError('Logo must be 2 MB or smaller.')
      event.target.value = ''
      return
    }

    setLogo(file)
    setPreviewUrl(URL.createObjectURL(file))
    setRemoveLogo(false)
    setLogoError('')
  }

  const removeSelectedLogo = () => {
    setLogo(null)
    setPreviewUrl('')
    setLogoError('')
    setRemoveLogo(mode === 'edit' && !!existingLogoUrl)
    if (logoInputRef.current) logoInputRef.current.value = ''
  }

  const submitForm = (values) => {
    clearErrors()
    onSubmit(values, { logo, removeLogo })
  }

  const displayedLogo = previewUrl || (!removeLogo ? existingLogoUrl : '')

  return (
    <div>
      <Link
        to="/companies"
        className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-[#6c5ce7]"
      >
        <ArrowLeft size={16} /> Back to Companies
      </Link>

      <h1 className="text-2xl font-bold text-slate-800">
        {mode === 'edit' ? 'Edit Company' : 'Add Company'}
      </h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        {mode === 'edit'
          ? 'Update the details of this company'
          : 'Enter the details for a new company'}
      </p>

      <form
        onSubmit={handleSubmit(submitForm)}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="mb-4 text-lg font-bold text-slate-800">Company Information</h2>

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          <FormField label="Company Name" required error={errors.companyName}>
            <input placeholder="Acme Aviation Pvt Ltd" className={inputClass(errors.companyName)} {...register('companyName')} />
          </FormField>

          <FormField label="Contact Person Name" required error={errors.name}>
            <input placeholder="e.g. Rahul Sharma" className={inputClass(errors.name)} {...register('name')} />
          </FormField>

          <FormField label="Email" required error={errors.email}>
            <input type="email" placeholder="company@example.com" className={inputClass(errors.email)} {...register('email')} />
          </FormField>

          {mode === 'add' && (
            <FormField label="Password" required error={errors.password}>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 8 characters"
                  className={inputClass(errors.password)}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </FormField>
          )}

          <FormField label="GSTIN" error={errors.gstin}>
            <input placeholder="22AAAAA0000A1Z5" className={inputClass(errors.gstin)} {...register('gstin')} />
          </FormField>

          <FormField label="Phone" error={errors.phone}>
            <input type="tel" placeholder="+919876543210" className={inputClass(errors.phone)} {...register('phone')} />
          </FormField>

          <FormField label="Pincode" error={errors.pincode}>
            <input inputMode="numeric" placeholder="560001" className={inputClass(errors.pincode)} {...register('pincode')} />
          </FormField>

          <FormField label="Address" error={errors.address} className="md:col-span-2">
            <textarea rows={3} placeholder="Street, city, state" className={inputClass(errors.address)} {...register('address')} />
          </FormField>
        </div>

        <div className="mt-6">
          <p className="mb-1.5 text-xs font-semibold text-slate-500">
            Logo <span className="font-normal">(Optional)</span>
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {displayedLogo && (
              <img src={displayedLogo} alt="Company logo preview" className="size-20 rounded-xl border border-slate-200 object-cover" />
            )}
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="companyLogo"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ImagePlus size={16} />
                {logo || existingLogoUrl ? 'Change logo' : 'Choose logo'}
              </label>
              <input
                ref={logoInputRef}
                id="companyLogo"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handleLogoChange}
              />
              {(logo || (mode === 'edit' && existingLogoUrl && !removeLogo)) && (
                <>
                  {logo && <span className="max-w-56 truncate text-sm text-slate-500">{logo.name}</span>}
                  <button
                    type="button"
                    onClick={removeSelectedLogo}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:text-red-700"
                  >
                    <X size={16} /> Remove
                  </button>
                </>
              )}
            </div>
          </div>
          {(logoError || errors.logo) && (
            <p className="mt-1 text-xs text-red-500">{logoError || errors.logo.message}</p>
          )}
          <p className="mt-1 text-xs text-slate-500">PNG, JPG, JPEG, or WebP. Maximum file size: 2 MB.</p>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending || !!logoError}
            className="rounded-lg bg-[#6c5ce7] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending
              ? mode === 'edit'
                ? 'Updating...'
                : 'Saving...'
              : mode === 'edit'
                ? 'Update Company'
                : 'Save Company'}
          </button>
        </div>
      </form>
    </div>
  )
}

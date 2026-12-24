import { useEffect, useMemo, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import FormField from '../../components/common/FormField'
import { useUpdateProfile } from '../../hooks/useAuth'
import { useAuthStore } from '../../store/authStore'
import { editCompanySchema } from '../../schemas/companySchema'
import { profileSchema } from '../../schemas/settingsSchema'
import { inputClass } from '../../utils/helpers'

const MAX_IMAGE_SIZE = 2 * 1024 * 1024
const IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || '?'
}

function AdminProfileTab({ user }) {
  const { mutate: updateProfile, isPending } = useUpdateProfile()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', email: '' },
  })

  useEffect(() => {
    if (user) reset({ name: user.name ?? '', email: user.email ?? '' })
  }, [user, reset])

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit(({ name }) => updateProfile({ name }))}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="text-lg font-bold text-slate-800">Profile</h2>
        <p className="mb-6 mt-1 text-sm text-slate-500">
          Update your name and email address
        </p>

        <div className="space-y-5">
          <FormField label="Name" required error={errors.name}>
            <input
              placeholder="Your name"
              className={inputClass(errors.name)}
              {...register('name')}
            />
          </FormField>

          <FormField label="Email" required error={errors.email}>
            <input
              type="email"
              placeholder="you@example.com"
              readOnly
              aria-readonly="true"
              className={`${inputClass(errors.email)} cursor-not-allowed read-only:border-slate-200 read-only:bg-slate-100 read-only:text-slate-400 read-only:focus:border-slate-200 read-only:focus:ring-0`}
              {...register('email')}
            />
          </FormField>
        </div>

        <div className="mt-8">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-xl bg-[#6c5ce7] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}

function RoleProfileTab({ user }) {
  const isCompany = user.role === 'COMPANY'
  const existingImageUrl = isCompany
    ? user.company?.logoUrl ?? ''
    : user.profileImageUrl ?? ''
  const companyName =
    user.company?.companyName ?? user.company?.name ?? user.companyName ?? ''
  const initialValues = useMemo(
    () =>
      isCompany
        ? {
            companyName:
              user.company?.companyName ??
              user.company?.name ??
              user.companyName ??
              '',
            name: user.name ?? '',
            email: user.email ?? '',
            gstin: user.company?.gstin ?? user.gstin ?? '',
            phone: user.company?.phone ?? user.phone ?? '',
            address: user.company?.address ?? user.address ?? '',
            pincode: user.company?.pincode ?? user.pincode ?? '',
          }
        : {
            name: user.name ?? '',
            email: user.email ?? '',
          },
    [isCompany, user]
  )
  const [image, setImage] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [removeExistingImage, setRemoveExistingImage] = useState(false)
  const [imageError, setImageError] = useState('')
  const [failedImageUrl, setFailedImageUrl] = useState('')
  const imageInputRef = useRef(null)
  const schema = isCompany ? editCompanySchema : profileSchema
  const { mutate: updateProfile, isPending } = useUpdateProfile()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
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
    setFailedImageUrl('')
  }, [existingImageUrl, previewUrl, removeExistingImage])

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!IMAGE_TYPES.has(file.type)) {
      setImage(null)
      setPreviewUrl('')
      setImageError('Choose a PNG, JPG, JPEG, or WebP image.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImage(null)
      setPreviewUrl('')
      setImageError('Image must be 2 MB or smaller.')
      event.target.value = ''
      return
    }

    setImage(file)
    setPreviewUrl(URL.createObjectURL(file))
    setRemoveExistingImage(false)
    setImageError('')
  }

  const handleRemoveImage = () => {
    setImage(null)
    setPreviewUrl('')
    setImageError('')
    setRemoveExistingImage(Boolean(existingImageUrl))
    if (imageInputRef.current) imageInputRef.current.value = ''
  }

  const saveProfile = (payload) => {
    updateProfile(payload, {
      onSuccess: () => {
        setImage(null)
        setPreviewUrl('')
        setRemoveExistingImage(false)
        setImageError('')
        if (imageInputRef.current) imageInputRef.current.value = ''
      },
    })
  }

  const onSubmit = (values) => {
    if (isCompany) {
      saveProfile({
        name: values.name,
        companyName: values.companyName,
        gstin: values.gstin,
        phone: values.phone,
        address: values.address,
        pincode: values.pincode,
        ...(image ? { logo: image } : {}),
        ...(removeExistingImage && !image ? { removeLogo: true } : {}),
      })
      return
    }

    saveProfile({
      name: values.name,
      ...(image ? { profileImage: image } : {}),
      ...(removeExistingImage && !image ? { removeProfileImage: true } : {}),
    })
  }

  const hasChanges = isDirty || Boolean(image || removeExistingImage)
  const displayedImage = previewUrl || (!removeExistingImage ? existingImageUrl : '')
  const initials = getInitials(isCompany ? companyName || user.name : user.name)
  const imageClassName = isCompany
    ? 'size-20 rounded-xl border border-slate-200 bg-white object-contain'
    : 'size-20 rounded-full border border-slate-200 object-cover'
  const readonlyInputClass =
    'cursor-not-allowed read-only:border-slate-200 read-only:bg-slate-100 read-only:text-slate-400 read-only:focus:border-slate-200 read-only:focus:ring-0'

  const imageControl = (
    <div className="mt-5">
      <p className="mb-1.5 text-xs font-semibold text-slate-500">
        {isCompany ? 'Company Logo' : 'Profile image'} <span className="font-normal">(Optional)</span>
      </p>
      <div className="flex flex-wrap items-center gap-4">
        {displayedImage && displayedImage !== failedImageUrl ? (
          <img
            src={displayedImage}
            alt={isCompany ? 'Company logo preview' : 'Profile image preview'}
            className={imageClassName}
            onError={() => setFailedImageUrl(displayedImage)}
          />
        ) : (
          <div
            className={`flex size-20 shrink-0 items-center justify-center bg-slate-200 text-lg font-bold text-slate-700 ${
              isCompany ? 'rounded-xl' : 'rounded-full'
            }`}
            aria-label={`${initials} initials`}
          >
            {initials}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="profileImage"
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ImagePlus size={16} />
            {image || existingImageUrl ? 'Change image' : 'Choose image'}
          </label>
          <input
            ref={imageInputRef}
            id="profileImage"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={handleImageChange}
          />
          {(image || (existingImageUrl && !removeExistingImage)) && (
            <button
              type="button"
              onClick={handleRemoveImage}
              className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:text-red-700"
            >
              <X size={16} /> Remove
            </button>
          )}
        </div>
      </div>
      {image && <span className="mt-1 block max-w-56 truncate text-sm text-slate-500">{image.name}</span>}
      {imageError && <p className="mt-1 text-xs text-red-500">{imageError}</p>}
      <p className="mt-1 text-xs text-slate-500">
        PNG, JPG, JPEG, or WebP. Maximum file size: 2 MB.
      </p>
    </div>
  )

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-6"
    >
      {isCompany ? (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-5 text-lg font-bold text-slate-800">Company Details</h2>
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <FormField label="Company Name" required error={errors.companyName}>
                <input
                  placeholder="Acme Aviation Pvt Ltd"
                  className={inputClass(errors.companyName)}
                  {...register('companyName')}
                />
              </FormField>
              <FormField label="GSTIN" error={errors.gstin}>
                <input
                  placeholder="22AAAAA0000A1Z5"
                  className={inputClass(errors.gstin)}
                  {...register('gstin')}
                />
              </FormField>
              <FormField label="Phone" error={errors.phone}>
                <input
                  type="tel"
                  placeholder="+919876543210"
                  className={inputClass(errors.phone)}
                  {...register('phone')}
                />
              </FormField>
              <FormField label="Pincode" error={errors.pincode}>
                <input
                  inputMode="numeric"
                  placeholder="560001"
                  className={inputClass(errors.pincode)}
                  {...register('pincode')}
                />
              </FormField>
              <FormField label="Address" error={errors.address} className="md:col-span-2">
                <textarea
                  rows={3}
                  placeholder="Street, city, state"
                  className={inputClass(errors.address)}
                  {...register('address')}
                />
              </FormField>
            </div>
            {imageControl}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-5 text-lg font-bold text-slate-800">Account</h2>
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <FormField label="Contact Person Name" required error={errors.name}>
                <input
                  placeholder="e.g. Rahul Sharma"
                  className={inputClass(errors.name)}
                  {...register('name')}
                />
              </FormField>
              <FormField label="Email" required error={errors.email}>
                <input
                  type="email"
                  readOnly
                  aria-readonly="true"
                  className={`${inputClass(errors.email)} ${readonlyInputClass}`}
                  {...register('email')}
                />
              </FormField>
            </div>
          </section>
        </>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-5 text-lg font-bold text-slate-800">Profile</h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
            <FormField label="Name" required error={errors.name}>
              <input
                placeholder="Your name"
                className={inputClass(errors.name)}
                {...register('name')}
              />
            </FormField>
            <FormField label="Email" required error={errors.email}>
              <input
                type="email"
                readOnly
                aria-readonly="true"
                className={`${inputClass(errors.email)} ${readonlyInputClass}`}
                {...register('email')}
              />
            </FormField>
            <FormField label="Company Name">
              <input
                value={companyName}
                readOnly
                aria-readonly="true"
                className={`${inputClass(false)} ${readonlyInputClass}`}
              />
            </FormField>
          </div>
          {imageControl}
        </section>
      )}

      <div>
        <button
          type="submit"
          disabled={isPending || !hasChanges || Boolean(imageError)}
          className="rounded-xl bg-[#6c5ce7] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  )
}

export default function ProfileTab() {
  const user = useAuthStore((state) => state.user)

  if (!user || user.role === 'ADMIN') return <AdminProfileTab user={user} />
  return <RoleProfileTab user={user} />
}

import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CompanyForm from './CompanyForm'
import { useCompany, useUpdateCompany } from '../../hooks/useCompanies'
import { editCompanySchema } from '../../schemas/companySchema'

export default function EditCompany() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: company, isLoading, isError, error } = useCompany(id)
  const { mutate: updateCompany, isPending, error: updateError } = useUpdateCompany()

  const initialValues = useMemo(
    () => ({
      companyName: company?.companyName ?? '',
      name: company?.name ?? '',
      email: company?.email ?? '',
      gstin: company?.gstin ?? '',
      phone: company?.phone ?? '',
      address: company?.address ?? '',
      pincode: company?.pincode ?? '',
    }),
    [company]
  )

  const handleSubmit = (values, { logo, removeLogo }) => {
    const payload = {
      id,
      companyName: values.companyName,
      name: values.name,
      email: values.email,
      gstin: values.gstin || undefined,
      phone: values.phone || undefined,
      address: values.address || undefined,
      pincode: values.pincode || undefined,
    }
    if (logo) payload.logo = logo
    if (removeLogo) payload.removeLogo = true

    updateCompany(payload, { onSuccess: () => navigate('/companies') })
  }

  if (isLoading) {
    return <p className="py-8 text-center text-sm text-slate-500">Loading...</p>
  }

  if (isError) {
    return <p className="py-8 text-center text-sm text-red-500">{error.message}</p>
  }

  if (!company) {
    return <p className="py-8 text-center text-sm text-slate-500">Company not found</p>
  }

  return (
    <CompanyForm
      mode="edit"
      initialValues={initialValues}
      existingLogoUrl={company.logoUrl}
      serverError={updateError}
      isPending={isPending}
      onSubmit={handleSubmit}
      onCancel={() => navigate('/companies')}
      schema={editCompanySchema}
    />
  )
}

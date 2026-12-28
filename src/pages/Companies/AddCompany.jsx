import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import CompanyForm from './CompanyForm'
import { useCreateCompany } from '../../hooks/useCompanies'
import { createCompanySchema } from '../../schemas/companySchema'

export default function AddCompany() {
  const navigate = useNavigate()
  const { mutate: createCompany, isPending, error } = useCreateCompany()
  const initialValues = useMemo(
    () => ({
      companyName: '',
      name: '',
      email: '',
      password: '',
      gstin: '',
      phone: '',
      address: '',
      pincode: '',
    }),
    []
  )

  const handleSubmit = (values, { logo }) => {
    createCompany(
      {
        companyName: values.companyName,
        name: values.name,
        email: values.email,
        password: values.password,
        gstin: values.gstin || undefined,
        phone: values.phone || undefined,
        address: values.address || undefined,
        pincode: values.pincode || undefined,
        ...(logo ? { logo } : {}),
      },
      { onSuccess: () => navigate('/companies') }
    )
  }

  return (
    <CompanyForm
      mode="add"
      initialValues={initialValues}
      serverError={error}
      isPending={isPending}
      onSubmit={handleSubmit}
      onCancel={() => navigate('/companies')}
      schema={createCompanySchema}
    />
  )
}

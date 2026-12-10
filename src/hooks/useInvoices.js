import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { createInvoice, getInvoices } from '../services/invoiceService'

export const useInvoicesPage = (params = {}) =>
  useQuery({
    queryKey: ['invoices', 'page', params],
    queryFn: () => getInvoices(params),
  })

export const useCreateInvoice = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createInvoice,
    onSuccess: (invoice) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      toast.success(`Invoice ${invoice.invoiceNumber} created successfully`)
    },
    onError: (error) => toast.error(error.message),
  })
}

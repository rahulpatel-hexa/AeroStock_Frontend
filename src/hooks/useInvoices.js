import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  addInvoicePayment,
  createInvoice,
  getInvoice,
  getInvoices,
} from '../services/invoiceService'

export const useInvoicesPage = (params = {}) =>
  useQuery({
    queryKey: ['invoices', 'page', params],
    queryFn: () => getInvoices(params),
  })

export const useInvoice = (id) =>
  useQuery({
    queryKey: ['invoices', id],
    queryFn: () => getInvoice(id),
    enabled: !!id,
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

export const useAddInvoicePayment = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }) => addInvoicePayment(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      toast.success('Payment added')
    },
    onError: (error) => toast.error(error.message),
  })
}

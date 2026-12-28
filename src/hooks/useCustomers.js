import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  getCustomersPage,
  getCustomer,
  createCustomer,
  updateCustomer,
  updateCustomerStatus,
} from '../services/customerService'

export const useCustomersPage = (params = {}) =>
  useQuery({
    queryKey: ['customers', 'page', params],
    queryFn: () => getCustomersPage(params),
  })

export const useCustomer = (id) =>
  useQuery({
    queryKey: ['customers', id],
    queryFn: () => getCustomer(id),
    enabled: !!id,
  })

export const useCreateCustomer = ({ showSuccessToast = true } = {}) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      if (showSuccessToast) {
        toast.success('Customer created')
      }
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useUpdateCustomer = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      toast.success('Customer updated')
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useUpdateCustomerStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateCustomerStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      toast.success('Customer status updated')
    },
    onError: (error) => toast.error(error.message),
  })
}

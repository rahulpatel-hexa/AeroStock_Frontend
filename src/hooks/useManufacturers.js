import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  createManufacturer,
  getAllManufacturers,
  getManufacturersPage,
  updateManufacturer,
  updateManufacturerStatus,
} from '../services/manufacturerService'

export const useManufacturers = (params = {}) =>
  useQuery({
    queryKey: ['manufacturers', 'page', params],
    queryFn: () => getManufacturersPage(params),
  })

export const useAllManufacturers = () =>
  useQuery({
    queryKey: ['manufacturers', 'all'],
    queryFn: getAllManufacturers,
  })

export const useCreateManufacturer = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createManufacturer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['manufacturers'] })
      toast.success('Manufacturer created')
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useUpdateManufacturer = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateManufacturer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['manufacturers'] })
      toast.success('Manufacturer updated')
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useUpdateManufacturerStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateManufacturerStatus,
    onMutate: async ({ id, isActive }) => {
      await queryClient.cancelQueries({ queryKey: ['manufacturers'] })
      const previousQueries = queryClient.getQueriesData({
        queryKey: ['manufacturers', 'page'],
      })

      queryClient.setQueriesData({ queryKey: ['manufacturers', 'page'] }, (current) => {
        if (!current?.items) return current
        return {
          ...current,
          items: current.items.map((manufacturer) =>
            manufacturer.id === id ? { ...manufacturer, isActive } : manufacturer
          ),
        }
      })

      return { previousQueries }
    },
    onError: (error, _variables, context) => {
      context?.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data)
      })
      toast.error(error.message || 'Failed to update manufacturer status')
    },
    onSuccess: () => toast.success('Manufacturer status updated'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['manufacturers'] }),
  })
}

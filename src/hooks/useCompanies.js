import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  createCompany,
  getCompaniesPage,
  getCompany,
  updateCompany,
  updateCompanyStatus,
} from '../services/companyService'

export const useCompaniesPage = (params = {}) =>
  useQuery({
    queryKey: ['companies', 'page', params],
    queryFn: () => getCompaniesPage(params),
  })

export const useCompany = (id) =>
  useQuery({
    queryKey: ['companies', id],
    queryFn: () => getCompany(id),
    enabled: !!id,
  })

export const useCreateCompany = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createCompany,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      toast.success('Company created')
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useUpdateCompany = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateCompany,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      toast.success('Company updated')
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useUpdateCompanyStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateCompanyStatus,
    onMutate: async ({ id, isActive }) => {
      await queryClient.cancelQueries({ queryKey: ['companies'] })
      const previousQueries = queryClient.getQueriesData({ queryKey: ['companies'] })

      queryClient.setQueriesData({ queryKey: ['companies'] }, (current) => {
        if (!current?.items) return current
        return {
          ...current,
          items: current.items.map((company) =>
            company.id === id ? { ...company, isActive } : company
          ),
        }
      })

      return { previousQueries }
    },
    onError: (error, _variables, context) => {
      context?.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data)
      })
      toast.error(error.message || 'Failed to update company status')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      toast.success('Company status updated')
    },
  })
}

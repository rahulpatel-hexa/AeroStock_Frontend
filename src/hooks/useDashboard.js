import { useQuery } from '@tanstack/react-query'
import {
  getDashboardLowStock,
  getDashboardRecentActivity,
  getDashboardStats,
} from '../services/dashboardService'

export const useDashboardStats = (filters = {}) =>
  useQuery({
    queryKey: ['dashboard', 'stats', filters],
    queryFn: () => getDashboardStats(filters),
  })

export const useDashboardRecentActivity = (limit = 5) =>
  useQuery({
    queryKey: ['dashboard', 'recent-activity', limit],
    queryFn: () => getDashboardRecentActivity(limit),
  })

export const useDashboardLowStock = () =>
  useQuery({
    queryKey: ['dashboard', 'low-stock'],
    queryFn: getDashboardLowStock,
  })

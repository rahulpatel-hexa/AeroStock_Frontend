import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  useDashboardRecentActivity,
  useDashboardStats,
} from '../../hooks/useDashboard'
import { useQuery } from '@tanstack/react-query'
import { getCompaniesPage } from '../../services/companyService'
import { useAuthStore } from '../../store/authStore'

const ACTIVITY_META = {
  RECEIVED: { label: 'Stock received', tone: 'positive' },
  OPENING: { label: 'Opening stock', tone: 'positive' },
  RETURN: { label: 'Stock returned', tone: 'positive' },
  ADJUSTMENT: { label: 'Stock adjusted', tone: 'neutral' },
  SOLD: { label: 'Stock sold / used', tone: 'negative' },
  INTERNAL_USE: { label: 'Stock sold / used', tone: 'negative' },
  RESERVED: { label: 'Reserved', tone: 'reserved' },
  RELEASED: { label: 'Reservation released', tone: 'positive' },
}

const formatActivityValue = (movementType, qty) => {
  const abs = Math.abs(Number(qty) || 0)
  if (movementType === 'RESERVED') return `${abs} item${abs === 1 ? '' : 's'}`
  if (qty > 0) return `+${qty}`
  return String(qty)
}

const activityValueClass = (tone) => {
  if (tone === 'positive') return 'text-emerald-600'
  if (tone === 'negative') return 'text-rose-600'
  if (tone === 'reserved') return 'text-amber-600'
  return 'text-slate-700'
}

function AdminDashboard() {
  const {
    data: companyCounts,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['dashboard', 'company-counts'],
    queryFn: async () => {
      const [allCompanies, activeCompanies] = await Promise.all([
        getCompaniesPage({ page: 1, limit: 1 }),
        getCompaniesPage({ page: 1, limit: 1, isActive: true }),
      ])
      return {
        total: allCompanies.pagination.total,
        active: activeCompanies.pagination.total,
      }
    },
  })

  const metricCards = [
    { label: 'Total Companies', value: companyCounts?.total },
    { label: 'Active Companies', value: companyCounts?.active },
  ]

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Overview of your companies.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">{card.label}</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {isLoading || isError ? '—' : card.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>
      {isError && (
        <p role="alert" className="mt-6 text-sm text-rose-600">
          Unable to load company stats: {error.message}
        </p>
      )}
    </div>
  )
}

function CompanyDashboard() {
  const navigate = useNavigate()
  const {
    data: dashboardStats,
    isLoading: statsLoading,
    isError: statsError,
    error: statsErrorDetails,
  } = useDashboardStats()
  const {
    data: activityData = [],
    isLoading: activityLoading,
    isError: activityError,
    error: activityErrorDetails,
  } = useDashboardRecentActivity(5)
  const availableQuantity = Number(dashboardStats?.availableQuantity ?? 0)
  const reservedQuantity = Number(dashboardStats?.reservedQuantity ?? 0)
  const soldQuantity = Number(dashboardStats?.soldQuantity ?? 0)
  const totalQuantity = availableQuantity + reservedQuantity + soldQuantity
  const getPercentage = (quantity) => (
    totalQuantity > 0 ? Math.round((quantity / totalQuantity) * 100) : 0
  )

  const recentActivity = useMemo(() => {
    return activityData.map((row) => {
      const meta = ACTIVITY_META[row.movementType] || {
        label: row.movementType || 'Stock update',
        tone: 'neutral',
      }
      const code = row.inventoryCode || '—'
      return {
        id: row.id,
        title: row.itemName || 'Inventory item',
        subtitle: `${meta.label} · ${code}`,
        value: formatActivityValue(row.movementType, row.quantityChange),
        tone: meta.tone,
      }
    })
  }, [activityData])

  const metricCards = [
    {
      label: 'Total Items',
      value: dashboardStats?.totalItems,
      dotClass: 'bg-[#6c5ce7]',
    },
    {
      label: 'Available',
      value: dashboardStats?.availableQuantity,
      dotClass: 'bg-emerald-500',
    },
    {
      label: 'Reserved',
      value: dashboardStats?.reservedQuantity,
      dotClass: 'bg-amber-400',
    },
    {
      label: 'Sold',
      value: dashboardStats?.soldQuantity,
      dotClass: 'bg-rose-500',
    },
  ]

  const overviewBars = [
    { label: 'Available', pct: getPercentage(availableQuantity), barClass: 'bg-emerald-500' },
    { label: 'Reserved', pct: getPercentage(reservedQuantity), barClass: 'bg-amber-400' },
    { label: 'Sold', pct: getPercentage(soldQuantity), barClass: 'bg-rose-500' },
  ]

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of your inventory and recent activity.
          </p>
        </div>
        {/* <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm"
        >
          Admin
          <ChevronLeft className="size-4 rotate-[-90deg] text-slate-400" />
        </button> */}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <p className="text-sm font-medium text-slate-500">{card.label}</p>
              <span className={`mt-1 size-2.5 rounded-full ${card.dotClass}`} />
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {statsLoading || statsError ? '—' : card.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>
      {statsError && (
        <p role="alert" className="mb-6 text-sm text-rose-600">
          Unable to load dashboard stats: {statsErrorDetails.message}
        </p>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-800">Recent Activity</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {activityLoading && (
              <p className="px-5 py-8 text-center text-sm text-slate-500">Loading activity…</p>
            )}
            {activityError && (
              <p role="alert" className="px-5 py-8 text-center text-sm text-rose-600">
                Unable to load recent activity: {activityErrorDetails.message}
              </p>
            )}
            {!activityLoading && !activityError && recentActivity.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No recent stock activity</p>
            )}
            {!activityLoading && !activityError &&
              recentActivity.map((row) => (
                <div key={row.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{row.title}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{row.subtitle}</p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold ${activityValueClass(row.tone)}`}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-800">Quick Actions</h2>
          </div>
          <div className="flex flex-col gap-3 p-5">
            <button
              type="button"
              onClick={() => navigate('/inventory/new')}
              className="w-full rounded-lg bg-[#6c5ce7] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5b4bd6]"
            >
              + Add Inventory Item
            </button>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Reports
            </button>
            <button
              type="button"
              onClick={() => navigate('/stock-history')}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              View Stock History
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-800">Inventory Overview</h2>
          <p className="mt-0.5 text-sm text-slate-500">Inventory status</p>
        </div>
        <div className="space-y-5 px-5 py-5">
          {overviewBars.map((bar) => (
            <div key={bar.label}>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">{bar.label}</span>
                <span className="font-semibold text-slate-800">
                  {statsLoading || statsError ? '—' : `${bar.pct}%`}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${bar.barClass}`}
                  style={{ width: statsLoading || statsError ? '0%' : `${bar.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)
  return user?.role === 'ADMIN' ? <AdminDashboard /> : <CompanyDashboard />
}

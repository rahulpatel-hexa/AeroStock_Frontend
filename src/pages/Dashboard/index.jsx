import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CircleAlert,
  IndianRupee,
  Package,
  ReceiptText,
  UsersRound,
  Wallet,
} from 'lucide-react'
import {
  useDashboardLowStock,
  useDashboardRecentActivity,
  useDashboardStats,
} from '../../hooks/useDashboard'
import { useQuery } from '@tanstack/react-query'
import { getCompaniesPage } from '../../services/companyService'
import { useAuthStore } from '../../store/authStore'
import { DEMO_INVOICES, DEMO_LOW_STOCK } from '../../data/dashboardData'

const DATE_FILTERS = [
  { value: 'today', label: 'Today' },
  { value: '7days', label: 'Last 7 Days' },
  { value: '30days', label: 'Last 30 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
]

const startOfDay = (date) => {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

const dateInputValue = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`

const getDateRange = (filter, customStart, customEnd) => {
  const today = startOfDay(new Date())
  let start
  let end = new Date(today)

  if (filter === 'today') {
    start = new Date(today)
  } else if (filter === '7days') {
    start = new Date(today)
    start.setDate(start.getDate() - 6)
  } else if (filter === 'month') {
    start = new Date(today.getFullYear(), today.getMonth(), 1)
  } else if (filter === 'custom') {
    start = customStart ? startOfDay(new Date(`${customStart}T00:00:00`)) : new Date(today)
    end = customEnd ? startOfDay(new Date(`${customEnd}T00:00:00`)) : new Date(today)
  } else {
    start = new Date(today)
    start.setDate(start.getDate() - 29)
  }

  end.setHours(23, 59, 59, 999)

  const duration = Math.max(
    1,
    Math.floor((startOfDay(end) - startOfDay(start)) / 86400000) + 1
  )
  const previousEnd = new Date(start)
  previousEnd.setMilliseconds(-1)
  const previousStart = startOfDay(previousEnd)
  previousStart.setDate(previousStart.getDate() - duration + 1)

  return { start, end, previousStart, previousEnd }
}

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)

const formatDate = (date) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(date)
  )

const getPeriodTotals = (invoices) => ({
  sales: invoices.reduce((sum, invoice) => sum + invoice.amount, 0),
  invoices: invoices.length,
  pending: invoices
    .filter((invoice) => invoice.status !== 'Paid')
    .reduce((sum, invoice) => sum + invoice.amount, 0),
  customers: new Set(invoices.map((invoice) => invoice.customer)).size,
})

const getChange = (current, previous) => {
  if (previous === 0) return current > 0 ? null : 0
  return Math.round(((current - previous) / previous) * 100)
}

function SalesTrendChart({ invoices, start, end }) {
  const dayCount = Math.max(
    1,
    Math.floor((startOfDay(end) - startOfDay(start)) / 86400000) + 1
  )
  const bucketCount = Math.min(12, dayCount)
  const points = Array.from({ length: bucketCount }, (_, index) => {
    const bucketStart = new Date(start)
    bucketStart.setDate(bucketStart.getDate() + Math.floor((index * dayCount) / bucketCount))
    const bucketEnd = new Date(start)
    bucketEnd.setDate(bucketEnd.getDate() + Math.floor(((index + 1) * dayCount) / bucketCount))
    return {
      date: bucketStart,
      total: invoices.reduce((sum, invoice) => {
        const invoiceDate = new Date(invoice.date)
        return invoiceDate >= bucketStart && invoiceDate < bucketEnd
          ? sum + invoice.amount
          : sum
      }, 0),
    }
  })
  const max = Math.max(...points.map((point) => point.total), 1)
  const chartWidth = 680
  const chartHeight = 210
  const chartPoints = points.map((point, index) => ({
    x: points.length === 1 ? chartWidth / 2 : 20 + (index * (chartWidth - 40)) / (points.length - 1),
    y: chartHeight - 20 - (point.total / max) * (chartHeight - 40),
    ...point,
  }))
  const line = chartPoints.map((point) => `${point.x},${point.y}`).join(' ')
  const area = `${chartPoints[0].x},${chartHeight} ${line} ${chartPoints[chartPoints.length - 1].x},${chartHeight}`

  return (
    <div className="px-4 pb-4 pt-3 sm:px-6">
      {invoices.length === 0 ? (
        <div className="flex h-56 items-center justify-center text-sm text-slate-500">
          No sales data for this period
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{formatCurrency(max)}</span>
            <span>{formatCurrency(0)}</span>
          </div>
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            role="img"
            aria-label="Sales trend chart"
            className="mt-2 h-52 w-full overflow-visible"
            preserveAspectRatio="none"
          >
            {[0, 1, 2, 3].map((lineIndex) => {
              const y = 10 + (lineIndex * (chartHeight - 30)) / 3
              return (
                <line
                  key={lineIndex}
                  x1="0"
                  y1={y}
                  x2={chartWidth}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 5"
                />
              )
            })}
            <polygon points={area} fill="url(#sales-chart-fill)" />
            <defs>
              <linearGradient id="sales-chart-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#6c5ce7" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#6c5ce7" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            <polyline
              points={line}
              fill="none"
              stroke="#6c5ce7"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {chartPoints.map((point, index) => (
              <circle
                key={`${point.date.toISOString()}-${index}`}
                cx={point.x}
                cy={point.y}
                r="4"
                fill="white"
                stroke="#6c5ce7"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          <div className="mt-2 flex justify-between gap-2 text-[11px] text-slate-400">
            {chartPoints.map((point, index) => (
              <span key={index} className={index % Math.ceil(points.length / 5) === 0 ? '' : 'invisible'}>
                {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(point.date)}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function SalesDashboard() {
  const [dateFilter, setDateFilter] = useState('30days')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const range = getDateRange(dateFilter, customStart, customEnd)
  const { start, end, previousStart, previousEnd } = range
  const invoices = useMemo(
    () => DEMO_INVOICES.filter((invoice) => {
      const date = new Date(invoice.date)
      return date >= start && date <= end
    }).sort((first, second) => new Date(second.date) - new Date(first.date)),
    [start, end]
  )
  const previousInvoices = DEMO_INVOICES.filter((invoice) => {
    const date = new Date(invoice.date)
    return date >= previousStart && date <= previousEnd
  })
  const totals = getPeriodTotals(invoices)
  const previousTotals = getPeriodTotals(previousInvoices)
  const cards = [
    { label: 'Total Sales', value: formatCurrency(totals.sales), previous: previousTotals.sales, previousDisplay: formatCurrency(previousTotals.sales), current: totals.sales, icon: IndianRupee, color: 'bg-violet-50 text-violet-600' },
    { label: 'Total Invoices', value: totals.invoices.toLocaleString('en-IN'), previous: previousTotals.invoices, previousDisplay: previousTotals.invoices.toLocaleString('en-IN'), current: totals.invoices, icon: ReceiptText, color: 'bg-blue-50 text-blue-600' },
    { label: 'Pending Payments', value: formatCurrency(totals.pending), previous: previousTotals.pending, previousDisplay: formatCurrency(previousTotals.pending), current: totals.pending, trendInverted: true, icon: Wallet, color: 'bg-amber-50 text-amber-600' },
    { label: 'Total Customers', value: totals.customers.toLocaleString('en-IN'), previous: previousTotals.customers, previousDisplay: previousTotals.customers.toLocaleString('en-IN'), current: totals.customers, icon: UsersRound, color: 'bg-emerald-50 text-emerald-600' },
  ]
  const topProducts = useMemo(() => {
    const products = new Map()
    invoices.forEach((invoice) => {
      invoice.products.forEach((product) => {
        const current = products.get(product.name) || { name: product.name, quantity: 0, revenue: 0 }
        current.quantity += product.quantity
        current.revenue += invoice.amount * (product.quantity / invoice.products.reduce((sum, item) => sum + item.quantity, 0))
        products.set(product.name, current)
      })
    })
    return [...products.values()].sort((first, second) => second.revenue - first.revenue).slice(0, 5)
  }, [invoices])

  return (
    <section className="mb-8 space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sales overview</h1>
          <p className="mt-1 text-sm text-slate-500">Track sales, invoices, and customer activity.</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <label className="relative min-w-0 flex-1 sm:min-w-[180px]">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <select
              aria-label="Dashboard date range"
              value={dateFilter}
              onChange={(event) => {
                const nextFilter = event.target.value
                setDateFilter(nextFilter)
                if (nextFilter === 'custom') {
                  const today = dateInputValue(new Date())
                  setCustomStart((current) => current || today)
                  setCustomEnd((current) => current || today)
                }
              }}
              className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20"
            >
              {DATE_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>{filter.label}</option>
              ))}
            </select>
          </label>
          {dateFilter === 'custom' && (
            <div className="flex gap-2">
              <input
                aria-label="Start date"
                type="date"
                value={customStart}
                max={customEnd || undefined}
                onChange={(event) => setCustomStart(event.target.value)}
                className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-[#6c5ce7] sm:px-3 sm:text-sm"
              />
              <input
                aria-label="End date"
                type="date"
                value={customEnd}
                min={customStart || undefined}
                onChange={(event) => setCustomEnd(event.target.value)}
                className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-[#6c5ce7] sm:px-3 sm:text-sm"
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          const change = getChange(card.current, card.previous)
          const positive = change === null || (card.trendInverted ? change <= 0 : change >= 0)
          return (
            <article key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <span className={`grid size-10 place-items-center rounded-xl ${card.color}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{card.value}</p>
              <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                {positive
                  ? <ArrowUpRight className="size-3.5 text-emerald-600" aria-hidden="true" />
                  : <ArrowDownRight className="size-3.5 text-rose-600" aria-hidden="true" />}
                <span className={`font-semibold ${positive ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {change === null ? 'New' : `${Math.abs(change)}%`}
                </span>
                <span>vs previous period ({card.previousDisplay})</span>
              </p>
            </article>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-3">
          <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
            <h2 className="font-bold text-slate-800">Sales trend</h2>
            <p className="mt-1 text-xs text-slate-500">{formatDate(start)} – {formatDate(end)}</p>
          </div>
          <SalesTrendChart invoices={invoices} start={start} end={end} />
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
            <h2 className="font-bold text-slate-800">Top products</h2>
            <p className="mt-1 text-xs text-slate-500">Best performers in this period</p>
          </div>
          {topProducts.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500">No product sales in this period</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {topProducts.map((product) => (
                <li key={product.name} className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
                      <Package className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">{product.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{product.quantity} sold</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-slate-800">{formatCurrency(product.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
            <h2 className="font-bold text-slate-800">Recent invoices</h2>
            <p className="mt-1 text-xs text-slate-500">Latest invoices in the selected period</p>
          </div>
          {invoices.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500">No invoices in this period</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 sm:px-6">Invoice</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3 sm:pr-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.slice(0, 6).map((invoice) => {
                    const statusClass = invoice.status === 'Paid'
                      ? 'bg-emerald-50 text-emerald-700'
                      : invoice.status === 'Overdue'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    return (
                      <tr key={invoice.invoiceNumber}>
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-800 sm:px-6">{invoice.invoiceNumber}</td>
                        <td className="max-w-40 truncate px-4 py-3.5 text-slate-600">{invoice.customer}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-slate-500">{formatDate(invoice.date)}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-700">{formatCurrency(invoice.amount)}</td>
                        <td className="px-4 py-3.5 sm:pr-6">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}>{invoice.status}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2">
              <CircleAlert className="size-4 text-amber-500" aria-hidden="true" />
              <h2 className="font-bold text-slate-800">Low stock alerts</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">Current stock levels</p>
          </div>
          {DEMO_LOW_STOCK.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500">No low stock items</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {DEMO_LOW_STOCK.map((item) => (
                <li key={item.name} className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
                  <p className="min-w-0 truncate text-sm font-medium text-slate-700">{item.name}</p>
                  <p className="shrink-0 text-right text-xs text-slate-500">
                    <span className="font-semibold text-rose-600">{item.currentStock} current</span>
                    {' / '}{item.minimumStock} min
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  )
}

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
  const {
    data: lowStockItems = [],
    isLoading: lowStockLoading,
    isError: lowStockError,
  } = useDashboardLowStock()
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
    <div className="space-y-7">
      {/* <SalesDashboard /> */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Inventory at a glance</h2>
          <p className="mt-1 text-sm text-slate-500">
            Live inventory totals, recent activity, and quick actions.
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

      <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <CircleAlert className="size-4 text-amber-500" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-800">Low Stock Alerts</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">Items below the configured stock threshold</p>
        </div>

        {lowStockLoading ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">Loading stock alerts…</p>
        ) : lowStockError ? (
          <p role="alert" className="px-5 py-8 text-center text-sm text-rose-600">
            Unable to load low stock alerts.
          </p>
        ) : lowStockItems.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No low stock items</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-5 py-3">Available Stock</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStockItems.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3.5 font-medium text-slate-700">{item.name}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-700">{item.available}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.available === 0
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                          }`}
                      >
                        {item.available === 0 ? 'Out of Stock' : 'Low Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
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
      </div> */}
    </div>
  )
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)
  return user?.role === 'ADMIN' ? <AdminDashboard /> : <CompanyDashboard />
}

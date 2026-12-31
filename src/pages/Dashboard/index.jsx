import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardClock,
  Factory,
  Grid2X2,
  IndianRupee,
  Layers3,
  Package,
  PackageCheck,
  ReceiptText,
  RefreshCw,
  ShoppingCart,
  TriangleAlert,
  Users,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import {
  useDashboardLowStock,
  useDashboardRecentActivity,
  useDashboardStats,
} from '../../hooks/useDashboard'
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

const formatMetric = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number.toLocaleString() : '—'
}

const formatActivityDate = (value) => {
  if (!value) return 'Date unavailable'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

const padDatePart = (value) => String(value).padStart(2, '0')

const toIsoDate = (date) => (
  `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`
)

const formatDisplayDate = (value) => {
  if (!value) return 'DD/MM/YYYY'
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

const getDashboardDateFilters = (range, customStart, customEnd) => {
  const toDate = (date) => toIsoDate(date)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (range === 'Custom Range') {
    return customStart && customEnd
      ? { startDate: customStart, endDate: customEnd }
      : {}
  }

  if (range === 'Today') {
    const date = toDate(today)
    return { startDate: date, endDate: date }
  }

  if (range === 'Yesterday') {
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const date = toDate(yesterday)
    return { startDate: date, endDate: date }
  }

  if (range === 'Last 7 Days') {
    const start = new Date(today)
    start.setDate(start.getDate() - 6)
    return { startDate: toDate(start), endDate: toDate(today) }
  }

  if (range === 'Last 30 Days') {
    const start = new Date(today)
    start.setDate(start.getDate() - 29)
    return { startDate: toDate(start), endDate: toDate(today) }
  }

  if (range === 'This Month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1)
    return { startDate: toDate(start), endDate: toDate(today) }
  }

  if (range === 'Last Month') {
    const start = new Date(today.getFullYear(), today.getMonth() - 1, 1)
    const end = new Date(today.getFullYear(), today.getMonth(), 0)
    return { startDate: toDate(start), endDate: toDate(end) }
  }

  if (range === 'This Year') {
    const start = new Date(today.getFullYear(), 0, 1)
    return { startDate: toDate(start), endDate: toDate(today) }
  }

  return {}
}

function DateCalendar({ anchorRect, value, minDate, startDate, endDate, onSelect, onClose }) {
  const calendarRef = useRef(null)
  const initialDate = value ? new Date(`${value}T00:00:00`) : new Date()
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  )
  const [position, setPosition] = useState(anchorRect)

  useEffect(() => {
    const updatePosition = () => {
      setPosition(anchorRect)
    }
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [anchorRect])

  useEffect(() => {
    const handleOutside = (event) => {
      if (
        calendarRef.current &&
        !calendarRef.current.contains(event.target) &&
        !event.target.closest('[data-date-picker-trigger]')
      ) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [onClose])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const width = Math.min(280, window.innerWidth - 24)
  const height = 320
  const left = Math.min(
    window.innerWidth - width - 12,
    Math.max(12, position.left),
  )
  const belowTop = position.bottom + 8
  const top = belowTop + height <= window.innerHeight - 12
    ? belowTop
    : Math.max(12, position.top - height - 8)

  const monthLabel = visibleMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
  const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1)
  const startOffset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() + 1,
    0,
  ).getDate()
  const cells = Array.from({ length: Math.ceil((startOffset + daysInMonth) / 7) * 7 }, (_, index) => {
    const dayNumber = index - startOffset + 1
    return dayNumber > 0 && dayNumber <= daysInMonth
      ? new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), dayNumber)
      : null
  })

  return createPortal(
    <div
      ref={calendarRef}
      role="dialog"
      aria-label="Choose date"
      className="fixed z-[100] rounded-xl border border-slate-200 bg-white p-3 shadow-2xl"
      style={{ left, top, width }}
    >
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          aria-label="Previous month"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-bold text-slate-800">{monthLabel}</span>
        <button
          type="button"
          onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          aria-label="Next month"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="grid gap-1 text-center" style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day) => (
          <span key={day} className="py-1 text-[11px] font-semibold text-slate-400">{day}</span>
        ))}
        {cells.map((date, index) => {
          if (!date) return <span key={`empty-${index}`} />
          const isoDate = toIsoDate(date)
          const disabled = minDate && isoDate < minDate
          const selected = isoDate === value
          const inRange = startDate && endDate && isoDate >= startDate && isoDate <= endDate
          return (
            <button
              type="button"
              key={isoDate}
              disabled={disabled}
              onClick={() => {
                onSelect(isoDate)
                onClose()
              }}
              className={`aspect-square rounded-lg text-xs font-medium ${disabled
                  ? 'cursor-not-allowed text-slate-300'
                  : selected
                    ? 'bg-violet-600 text-white'
                    : inRange
                      ? 'bg-violet-100 text-violet-700'
                      : 'text-slate-700 hover:bg-violet-50'
                }`}
            >
              {date.getDate()}
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <button type="button" onClick={onClose} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
          Close
        </button>
        <button
          type="button"
          disabled={minDate && toIsoDate(new Date()) < minDate}
          onClick={() => {
            onSelect(toIsoDate(new Date()))
            onClose()
          }}
          className="text-xs font-bold text-violet-700 disabled:text-slate-300"
        >
          Today
        </button>
      </div>
    </div>,
    document.body,
  )
}

function DatePickerField({ label, value, minDate, startDate, endDate, onChange }) {
  const triggerRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [anchorRect, setAnchorRect] = useState(null)

  const closeCalendar = () => setOpen(false)

  const updateAnchor = () => {
    if (triggerRef.current) setAnchorRect(triggerRef.current.getBoundingClientRect())
  }

  useEffect(() => {
    if (!open) return undefined
    updateAnchor()
    window.addEventListener('resize', updateAnchor)
    window.addEventListener('scroll', updateAnchor, true)
    return () => {
      window.removeEventListener('resize', updateAnchor)
      window.removeEventListener('scroll', updateAnchor, true)
    }
  }, [open])

  useEffect(() => {
    const handleOtherPickerOpen = (event) => {
      if (event.detail !== triggerRef.current) setOpen(false)
    }
    window.addEventListener('date-picker-open', handleOtherPickerOpen)
    return () => window.removeEventListener('date-picker-open', handleOtherPickerOpen)
  }, [])

  return (
    <>
      <label className="min-w-0 text-xs font-semibold text-slate-600">
        {label}
        <button
          ref={triggerRef}
          type="button"
          data-date-picker-trigger
          onClick={() => {
            updateAnchor()
            setOpen((current) => {
              const nextOpen = !current
              if (nextOpen) {
                window.dispatchEvent(new CustomEvent('date-picker-open', {
                  detail: triggerRef.current,
                }))
              }
              return nextOpen
            })
          }}
          className="mt-1.5 flex min-w-0 w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-xs text-slate-700 outline-none hover:border-violet-300 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
        >
          <span className={value ? '' : 'text-slate-400'}>{formatDisplayDate(value)}</span>
          <CalendarDays size={14} className="shrink-0 text-violet-600" />
        </button>
      </label>
      {open && anchorRect && (
        <DateCalendar
          anchorRect={anchorRect}
          value={value}
          minDate={minDate}
          startDate={startDate}
          endDate={endDate}
          onSelect={onChange}
          onClose={closeCalendar}
        />
      )}
    </>
  )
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

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-[28px]">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Overview of your companies.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          { label: 'Total Companies', value: companyCounts?.total },
          { label: 'Active Companies', value: companyCounts?.active },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">{card.label}</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {isLoading || isError ? '—' : formatMetric(card.value)}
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
  const dateFilterButtonRef = useRef(null)
  const dateMenuPopupRef = useRef(null)
  const [dateMenuOpen, setDateMenuOpen] = useState(false)
  const [dateMenuPosition, setDateMenuPosition] = useState({ left: 12, top: 12, width: 320 })
  const [dateRange, setDateRange] = useState('Last 30 Days')
  const [customRange, setCustomRange] = useState(false)
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [draftRange, setDraftRange] = useState('Last 30 Days')
  const [draftCustomStart, setDraftCustomStart] = useState('')
  const [draftCustomEnd, setDraftCustomEnd] = useState('')
  const dashboardFilters = useMemo(
    () => getDashboardDateFilters(dateRange, customStart, customEnd),
    [dateRange, customStart, customEnd],
  )

  useEffect(() => {
    if (!dateMenuOpen) return undefined
    const updatePosition = () => {
      if (!dateFilterButtonRef.current) return
      const rect = dateFilterButtonRef.current.getBoundingClientRect()
      const width = Math.min(320, window.innerWidth - 24)
      const left = Math.min(
        window.innerWidth - width - 12,
        Math.max(12, rect.right - width),
      )
      const estimatedHeight = customRange ? 620 : 470
      const belowTop = rect.bottom + 8
      const top = belowTop + estimatedHeight <= window.innerHeight - 12
        ? belowTop
        : Math.max(12, rect.top - estimatedHeight - 8)
      setDateMenuPosition({ left, top, width })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [dateMenuOpen, customRange])

  useEffect(() => {
    if (!dateMenuOpen) return undefined
    const handleOutside = (event) => {
      if (
        dateMenuPopupRef.current &&
        !dateMenuPopupRef.current.contains(event.target) &&
        dateFilterButtonRef.current &&
        !dateFilterButtonRef.current.contains(event.target) &&
        !event.target.closest('[role="dialog"]')
      ) {
        setDateMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [dateMenuOpen])

  const {
    data: dashboardStats,
    isLoading: statsLoading,
    isError: statsError,
  } = useDashboardStats(dashboardFilters)
  const {
    data: activityData = [],
    isLoading: activityLoading,
    isError: activityError,
  } = useDashboardRecentActivity(5)
  const {
    data: lowStockItems = [],
    isLoading: lowStockLoading,
    isError: lowStockError,
  } = useDashboardLowStock()

  const recentActivity = useMemo(() => activityData.map((row) => {
    const meta = ACTIVITY_META[row.movementType] || {
      label: row.movementType || 'Stock update',
      tone: 'neutral',
    }
    const performedBy = row.performedBy || 'Unknown user'
    const createdAt = formatActivityDate(row.createdAt)
    return {
      id: row.id,
      title: row.itemName || 'Inventory item',
      subtitle: `${meta.label} · ${row.inventoryCode || '—'}`,
      meta: `${performedBy} · ${createdAt}`,
      value: formatActivityValue(row.movementType, row.quantityChange),
      tone: meta.tone,
    }
  }), [activityData])

  const lowStockCount = lowStockItems.filter((item) => Number(item.available) > 0).length
  const outOfStockCount = lowStockItems.filter((item) => Number(item.available) === 0).length

  const inventoryCards = [
    {
      label: 'Total Inventory Items',
      value: dashboardStats?.inventoryOverview?.totalItems,
      icon: Package,
      iconClass: 'bg-violet-100 text-violet-700',
      detail: 'Total item records',
    },
    {
      label: 'Low Stock Items',
      value: dashboardStats?.inventoryOverview?.lowStockItems,
      icon: TriangleAlert,
      iconClass: 'bg-amber-100 text-amber-700',
      detail: 'Below configured threshold',
    },
    {
      label: 'Out of Stock',
      value: dashboardStats?.inventoryOverview?.outOfStockItems,
      icon: Package,
      iconClass: 'bg-rose-100 text-rose-700',
      detail: 'No available quantity',
    },
    {
      label: 'Total Stock Value',
      value: dashboardStats?.inventoryOverview?.totalStockValue,
      icon: IndianRupee,
      iconClass: 'bg-emerald-100 text-emerald-700',
      detail: 'Based on purchase price',
    },
  ]

  const businessCards = [
    { label: 'Total Customers', value: dashboardStats?.businessOverview?.totalCustomers, icon: Users, iconClass: 'text-violet-600' },
    { label: 'Total Manufacturers', value: dashboardStats?.businessOverview?.totalManufacturers, icon: Factory, iconClass: 'text-emerald-600' },
    { label: 'Total Categories', value: dashboardStats?.businessOverview?.totalCategories, icon: Grid2X2, iconClass: 'text-violet-600' },
  ]

  const invoiceCards = [
    { label: 'Total Invoices', value: dashboardStats?.invoiceOverview?.totalInvoices, icon: ReceiptText, iconClass: 'text-violet-600' },
    { label: 'Paid Amount', value: dashboardStats?.invoiceOverview?.paidAmount, icon: CheckCircle2, iconClass: 'text-emerald-600' },
    { label: 'Pending Amount', value: dashboardStats?.invoiceOverview?.pendingAmount, icon: ClipboardClock, iconClass: 'text-amber-600' },
    { label: 'Overdue Invoices', value: dashboardStats?.invoiceOverview?.overdueInvoices, icon: TriangleAlert, iconClass: 'text-rose-600' },
  ]

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            Company Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of your company&apos;s inventory and business operations.
          </p>
        </div>

        <div className="relative z-20">
          <button
            ref={dateFilterButtonRef}
            type="button"
            onClick={() => {
              setDraftRange(dateRange)
              setDraftCustomStart(customStart)
              setDraftCustomEnd(customEnd)
              setCustomRange(dateRange === 'Custom Range')
              setDateMenuOpen((open) => !open)
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-violet-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm sm:w-auto"
          >
            <CalendarDays size={15} className="text-violet-600" />
            {dateRange}
            <ChevronDown size={14} />
          </button>
          {dateMenuOpen && (
            createPortal(
              <div
                ref={dateMenuPopupRef}
                className="fixed z-[90] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
                style={{
                  left: dateMenuPosition.left,
                  top: dateMenuPosition.top,
                  width: dateMenuPosition.width,
                  maxHeight: 'calc(100vh - 24px)',
                }}
              >
                <p className="mb-3 text-sm font-bold text-slate-800">Select Date Range</p>
                {['Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days', 'This Month', 'Last Month', 'This Year'].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setDraftRange(option)
                      setCustomRange(false)
                    }}
                    className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                  >
                    <span className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${draftRange === option && !customRange ? 'border-violet-600' : 'border-slate-300'}`}>
                      {draftRange === option && !customRange && <span className="size-2 rounded-full bg-violet-600" />}
                    </span>
                    {option}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setDraftRange('Custom Range')
                    setCustomRange(true)
                  }}
                  className="mt-1 flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                >
                  <span className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${customRange ? 'border-violet-600' : 'border-slate-300'}`}>
                    {customRange && <span className="size-2 rounded-full bg-violet-600" />}
                  </span>
                  Custom Date Range
                </button>
                {customRange && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <DatePickerField
                        label="Start Date"
                        value={draftCustomStart}
                        startDate={draftCustomStart}
                        endDate={draftCustomEnd}
                        onChange={(value) => {
                          setDraftCustomStart(value)
                          if (draftCustomEnd && draftCustomEnd < value) setDraftCustomEnd('')
                        }}
                      />
                      <DatePickerField
                        label="End Date"
                        value={draftCustomEnd}
                        minDate={draftCustomStart}
                        startDate={draftCustomStart}
                        endDate={draftCustomEnd}
                        onChange={setDraftCustomEnd}
                      />
                    </div>
                  </div>
                )}
                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftRange(dateRange)
                      setDraftCustomStart(customStart)
                      setDraftCustomEnd(customEnd)
                      setCustomRange(dateRange === 'Custom Range')
                      setDateMenuOpen(false)
                    }}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={draftRange === 'Custom Range' && (!draftCustomStart || !draftCustomEnd)}
                    onClick={() => {
                      setDateRange(draftRange)
                      setCustomStart(draftCustomStart)
                      setCustomEnd(draftCustomEnd)
                      setDateMenuOpen(false)
                    }}
                    className="flex-1 rounded-lg bg-violet-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
              </div>,
              document.body,
            )
          )}
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center gap-2 px-5 py-4">
          <span className="flex size-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
            <Package size={16} />
          </span>
          <h2 className="text-sm font-bold text-slate-900">Inventory Overview</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 px-3 pb-4 sm:grid-cols-2 xl:grid-cols-4">
          {inventoryCards.map((card) => {
            const Icon = card.icon
            return (
              <div key={card.label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-3">
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${card.iconClass}`}>
                    <Icon size={21} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                      {statsLoading || statsError ? '—' : card.value === null ? '—' : formatMetric(card.value)}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-slate-500">{card.detail}</p>
              </div>
            )
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center gap-2 px-5 py-4">
            <Users size={17} className="text-violet-600" />
            <h2 className="text-sm font-bold text-slate-900">Business Overview</h2>
          </div>
          <div className="grid grid-cols-3 gap-3 px-4 pb-4">
            {businessCards.map((card) => {
              const Icon = card.icon
              return (
                <div key={card.label} className="rounded-xl bg-slate-50/70 px-2 py-3 text-center">
                  <Icon size={20} className={`mx-auto ${card.iconClass}`} />
                  <p className="mt-2 text-[11px] leading-tight text-slate-500">{card.label}</p>
                  <p className="mt-1 text-xl font-bold text-slate-950">{card.value === null ? '—' : formatMetric(card.value)}</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center gap-2 px-5 py-4">
            <ReceiptText size={17} className="text-violet-600" />
            <h2 className="text-sm font-bold text-slate-900">Invoice Overview</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4">
            {invoiceCards.map((card) => {
              const Icon = card.icon
              return (
                <div key={card.label} className="rounded-xl bg-slate-50/70 px-2 py-3 text-center">
                  <Icon size={20} className={`mx-auto ${card.iconClass}`} />
                  <p className="mt-2 text-[11px] leading-tight text-slate-500">{card.label}</p>
                  <p className="mt-1 text-lg font-bold text-slate-950 sm:text-xl">{card.value === null ? '—' : formatMetric(card.value)}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <TriangleAlert size={17} className="text-amber-500" />
              <h2 className="text-sm font-bold text-slate-900">Low Stock Alerts</h2>
            </div>
            {/* <button type="button" onClick={() => navigate('/settings')} className="text-xs font-bold text-violet-700">View All</button> */}
          </div>
          {lowStockLoading ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">Loading stock alerts…</p>
          ) : lowStockError ? (
            <p role="alert" className="px-5 py-8 text-center text-sm text-rose-600">Unable to load low stock alerts.</p>
          ) : lowStockItems.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <CheckCircle2 className="mx-auto size-7 text-emerald-500" />
              <p className="mt-2 text-sm text-slate-600">No low stock items</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[450px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Item</th>
                    <th className="px-3 py-3 font-semibold">Available</th>
                    {/* <th className="px-3 py-3 font-semibold">Threshold</th> */}
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lowStockItems.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-3 font-medium text-slate-700">{item.name}</td>
                      <td className="px-3 py-3 text-slate-700">{item.available}</td>
                      {/* <td className="px-3 py-3 text-slate-700">10</td> */}
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${item.available === 0 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                          {item.available === 0 ? 'Out of Stock' : 'Low Stock'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <Layers3 size={17} className="text-violet-600" />
              <h2 className="text-sm font-bold text-slate-900">Recent Activities</h2>
            </div>
            {/* <button type="button" onClick={() => navigate('/stock-history')} className="inline-flex items-center gap-1 text-xs font-bold text-violet-700">
              View All <ArrowRight size={13} />
            </button> */}
          </div>
          <div className="divide-y divide-slate-100">
            {activityLoading && <p className="px-5 py-8 text-center text-sm text-slate-500">Loading activity…</p>}
            {activityError && <p role="alert" className="px-5 py-8 text-center text-sm text-rose-600">Unable to load recent activity.</p>}
            {!activityLoading && !activityError && recentActivity.length === 0 && <p className="px-5 py-8 text-center text-sm text-slate-500">No recent stock activity</p>}
            {!activityLoading && !activityError && recentActivity.map((row) => (
              <div key={row.id} className="flex items-center gap-3 px-5 py-3">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${row.tone === 'negative' ? 'bg-rose-50 text-rose-600' : row.tone === 'reserved' ? 'bg-amber-50 text-amber-600' : 'bg-violet-50 text-violet-600'}`}>
                  {row.tone === 'negative' ? <ShoppingCart size={16} /> : row.tone === 'reserved' ? <ClipboardClock size={16} /> : <PackageCheck size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-800">{row.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{row.subtitle}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">{row.meta}</p>
                </div>
                <span className={`text-xs font-bold ${activityValueClass(row.tone)}`}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Quick Actions</h2>
          <p className="mt-1 text-xs text-slate-500">Frequently used inventory tasks</p>
        </div>
        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
          <button type="button" onClick={() => navigate('/inventory/new')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700">
            <Package size={17} /> Add Inventory Item
          </button>
          <button type="button" onClick={() => navigate('/invoices/new')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <ReceiptText size={17} /> Create Invoive
          </button>
          <button type="button" onClick={() => navigate('/stock-history')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <ClipboardClock size={17} /> View Stock History
          </button>
        </div>
      </section>
    </div>
  )
}

export default function Dashboard() {
  const user = useAuthStore((state) => state.user)
  return user?.role === 'ADMIN' ? <AdminDashboard /> : <CompanyDashboard />
}

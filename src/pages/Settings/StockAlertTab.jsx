import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Bell, Check, ChevronDown, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getStockAlertThreshold,
  saveStockAlertThreshold,
} from '../../services/settingsService'

const STOCK_ALERT_OPTIONS = [5, 10, 30, 50, 100]

export default function StockAlertTab() {
  const queryClient = useQueryClient()
  const [threshold, setThreshold] = useState(10)
  const [saved, setSaved] = useState(false)
  const [isOpen, setIsOpen] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const loadThreshold = async () => {
      try {
        const savedThreshold = await getStockAlertThreshold()
        if (STOCK_ALERT_OPTIONS.includes(savedThreshold)) {
          setThreshold(savedThreshold)
        }
      } catch (error) {
        toast.error(error.message || 'Failed to load stock alert threshold')
      } finally {
        setIsLoading(false)
      }
    }

    loadThreshold()
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSave = async (event) => {
    event.preventDefault()
    setIsSaving(true)

    try {
      const savedThreshold = await saveStockAlertThreshold(threshold)
      setThreshold(savedThreshold)
      setSaved(true)
      await queryClient.invalidateQueries({
        queryKey: ['dashboard', 'low-stock'],
      })
    } catch (error) {
      toast.error(error.message || 'Failed to save stock alert threshold')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave}>
      <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex min-h-[420px] items-stretch">
          <div className="flex-1 p-8">
            <div className="flex items-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-xl bg-[#f1efff] text-[#5b43ef]">
                <Bell size={26} fill="currentColor" strokeWidth={1.8} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Stock Alert</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Configure when low stock alerts should be received.
                </p>
              </div>
            </div>

            <div className="mt-14 flex items-start gap-5">
              <label
                id="stock-alert-label"
                className="pt-3 text-sm font-semibold text-slate-700"
              >
                Receive alert when stock is less than:
              </label>

              <div ref={dropdownRef} className="relative w-40">
                <button
                  type="button"
                  aria-labelledby="stock-alert-label"
                  aria-haspopup="listbox"
                  aria-expanded={isOpen}
                  onClick={() => setIsOpen((open) => !open)}
                  className="flex h-11 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-4 text-sm text-slate-700 outline-none hover:border-slate-400 focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20"
                >
                  {threshold}
                  <ChevronDown
                    size={16}
                    className={`text-slate-500 transition ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div
                    role="listbox"
                    aria-label="Low stock threshold"
                    className="absolute left-0 top-12 z-10 w-full overflow-hidden rounded-lg border border-slate-300 bg-white py-1 shadow-xl"
                  >
                    {STOCK_ALERT_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="option"
                        aria-selected={threshold === option}
                        onClick={() => {
                          setThreshold(option)
                          setSaved(false)
                          setIsOpen(false)
                        }}
                        className={`flex h-9 w-full items-center justify-between px-4 text-left text-sm transition ${
                          threshold === option
                            ? 'bg-[#5b43ef] font-semibold text-white'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {option}
                        {threshold === option && <Check size={16} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-10 flex items-center gap-4">
              <button
                type="submit"
                disabled={isLoading || isSaving}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#5b43ef] px-6 text-sm font-semibold text-white shadow-sm hover:bg-[#4d37df] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
              {saved && (
                <span role="status" className="text-sm font-medium text-emerald-600">
                  Saved successfully
                </span>
              )}
            </div>
          </div>

          <div className="hidden min-h-full w-[40%] items-center justify-center bg-gradient-to-br from-[#fff3fb] via-[#f7efff] to-[#f1efff] md:flex">
            <StockAlertIllustration />
          </div>
        </div>
      </section>
    </form>
  )
}

function StockAlertIllustration() {
  return (
    <svg
      viewBox="0 0 360 230"
      role="img"
      aria-label="Low stock alert illustration"
      className="h-64 w-full max-w-sm"
    >
      <g fill="#b6aaf7">
        <rect x="92" y="104" width="70" height="66" rx="7" />
        <rect x="164" y="104" width="70" height="66" rx="7" />
        <rect x="236" y="104" width="70" height="66" rx="7" />
        <rect x="128" y="64" width="70" height="66" rx="7" />
        <rect x="200" y="64" width="70" height="66" rx="7" />
      </g>
      <g fill="#fff">
        <rect x="99" y="111" width="56" height="52" rx="4" />
        <rect x="171" y="111" width="56" height="52" rx="4" />
        <rect x="243" y="111" width="56" height="52" rx="4" />
        <rect x="135" y="71" width="56" height="52" rx="4" />
        <rect x="207" y="71" width="56" height="52" rx="4" />
      </g>
      <g fill="#d0c6fb">
        <rect x="115" y="111" width="23" height="34" rx="2" />
        <rect x="187" y="111" width="23" height="34" rx="2" />
        <rect x="259" y="111" width="23" height="34" rx="2" />
        <rect x="151" y="71" width="23" height="34" rx="2" />
        <rect x="223" y="71" width="23" height="34" rx="2" />
      </g>
      <g fill="#7b65eb">
        <rect x="128" y="99" width="70" height="37" rx="6" />
        <rect x="200" y="99" width="70" height="37" rx="6" />
      </g>
      <g transform="translate(248 20)">
        <path d="M30 14c-12 0-21 9-21 21v15l-7 10h56l-7-10V35c0-12-9-21-21-21Z" fill="#6950e8" />
        <path d="M22 61h16c-1 5-4 8-8 8s-7-3-8-8Z" fill="#6950e8" />
        <path d="M30 5V0M9 11 5 7M51 11l4-4M4 31H0M60 31h4" stroke="#6950e8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="30" cy="40" r="8" fill="#f9f6ff" />
      </g>
    </svg>
  )
}

import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Download,
  Eye,
  EllipsisVertical,
  LoaderCircle,
  Wallet,
} from 'lucide-react'

export default function InvoiceActionsMenu({
  invoice,
  open,
  onOpenChange,
  onView,
  onAddPayment,
  onDownload,
  isDownloading,
}) {
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const [position, setPosition] = useState(null)
  const menuId = useId()
  const canAddPayment =
    invoice.status === 'ISSUED' &&
    ['UNPAID', 'PARTIAL'].includes(invoice.paymentStatus)
  const canCancel = invoice.status === 'ISSUED'

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null)
      return undefined
    }

    const trigger = triggerRef.current
    const menu = menuRef.current
    const initialAnchor = trigger?.getBoundingClientRect()
    if (
      !trigger ||
      !menu ||
      !initialAnchor?.width ||
      !initialAnchor?.height
    ) {
      setPosition(null)
      return undefined
    }

    const updatePosition = () => {
      const anchor = trigger.getBoundingClientRect()
      if (!anchor.width || !anchor.height) {
        setPosition(null)
        onOpenChange(false)
        return
      }

      const bounds = menu.getBoundingClientRect()
      const margin = 8
      const spaceBelow = window.innerHeight - anchor.bottom - margin
      const spaceAbove = anchor.top - margin
      const openAbove =
        spaceBelow < bounds.height && spaceAbove > spaceBelow
      const maxLeft = Math.max(
        margin,
        window.innerWidth - bounds.width - margin
      )
      const left = Math.min(
        Math.max(margin, anchor.right - bounds.width),
        maxLeft
      )
      const desiredTop = openAbove
        ? anchor.top - bounds.height
        : anchor.bottom
      const maxTop = Math.max(
        margin,
        window.innerHeight - bounds.height - margin
      )

      setPosition({
        left,
        top: Math.min(Math.max(margin, desiredTop), maxTop),
      })
    }

    const handlePointerDown = (event) => {
      if (
        !menuRef.current?.contains(event.target) &&
        !triggerRef.current?.contains(event.target)
      ) {
        onOpenChange(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onOpenChange(false)
        triggerRef.current?.focus()
      }
    }

    updatePosition()
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open, onOpenChange])

  const closeAndRun = (action) => {
    onOpenChange(false)
    action()
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        title="More actions"
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => onOpenChange(!open)}
        className="flex size-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#6c5ce7]"
      >
        <EllipsisVertical size={18} />
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            className="fixed z-[100] max-h-[calc(100vh-16px)] min-w-[180px] max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
            style={{
              top: position?.top ?? 0,
              left: position?.left ?? 0,
              visibility: position ? 'visible' : 'hidden',
            }}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => closeAndRun(onView)}
              className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-slate-700 hover:bg-slate-50"
            >
              <Eye size={16} />
              View Details
            </button>
            {canAddPayment && (
              <button
                type="button"
                role="menuitem"
                onClick={() => closeAndRun(onAddPayment)}
                className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-slate-700 hover:bg-slate-50"
              >
                <Wallet size={16} />
                Add Payment
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              disabled={isDownloading}
              onClick={() => closeAndRun(onDownload)}
              className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDownloading ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Download size={16} />
              )}
              {isDownloading ? 'Downloading...' : 'Download Invoice'}
            </button>
            {/* {canCancel && (
              <>
                <div role="separator" className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  disabled
                  title="Invoice cancellation is not available yet"
                  className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-sm text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel Invoice
                </button>
              </>
            )} */}
          </div>,
          document.body
        )}
    </>
  )
}

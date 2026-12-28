import { useEffect, useState } from 'react'
import { Download, LoaderCircle } from 'lucide-react'
import Modal from '../../components/common/Modal'
import { getInvoicePdfBlob } from '../../services/invoiceService'

export default function InvoicePreviewModal({
  invoice,
  onClose,
  onLoadingChange,
}) {
  const [pdfUrl, setPdfUrl] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isActive = true
    let objectUrl = ''

    const loadPdf = async () => {
      try {
        const blob = await getInvoicePdfBlob(invoice.id)
        const pdfBlob =
          blob.type === 'application/pdf'
            ? blob
            : new Blob([blob], { type: 'application/pdf' })
        objectUrl = window.URL.createObjectURL(pdfBlob)

        if (isActive) {
          setPdfUrl(objectUrl)
        }
      } catch (error) {
        if (isActive) {
          setErrorMessage(error.message || 'Failed to load invoice preview')
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
          onLoadingChange(false)
        }
      }
    }

    loadPdf()

    return () => {
      isActive = false
      if (objectUrl) window.URL.revokeObjectURL(objectUrl)
    }
  }, [invoice.id, onLoadingChange])

  const handleDownload = () => {
    if (!pdfUrl) return

    const link = document.createElement('a')
    link.href = pdfUrl
    link.download = `${invoice.invoiceNumber || 'invoice'}.pdf`
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return (
    <Modal
      open
      title={`Invoice ${invoice.invoiceNumber || '—'}`}
      onClose={onClose}
      size="xl"
    >
      {isLoading && (
        <div className="flex h-[75vh] items-center justify-center">
          <LoaderCircle className="size-8 animate-spin text-[#6c5ce7]" />
        </div>
      )}

      {!isLoading && errorMessage && (
        <div
          role="alert"
          className="flex h-[75vh] items-center justify-center rounded-xl bg-red-50 px-6 text-center text-sm text-red-600"
        >
          {errorMessage}
        </div>
      )}

      {!isLoading && !errorMessage && pdfUrl && (
        <iframe
          title={`Invoice ${invoice.invoiceNumber || 'preview'}`}
          src={pdfUrl}
          className="h-[75vh] w-full rounded-xl border border-slate-200 bg-slate-100"
        />
      )}

      <div className="mt-5 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Close
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={!pdfUrl}
          className="inline-flex items-center gap-2 rounded-lg bg-[#6c5ce7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download size={16} />
          Download
        </button>
      </div>
    </Modal>
  )
}

import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, FileSpreadsheet, Upload, ArrowLeft } from 'lucide-react'
import Papa from 'papaparse'
import { useImportInventoryItems } from '../../hooks/useInventory'

const MAX_FILE_SIZE = 5 * 1024 * 1024

const REQUIRED_COLUMNS = [
  'trackingType',
  'name',
  'category',
  'partNumber',
  'conditionValue',
  'quantity',
  'currency',
]

const OPTIONAL_COLUMNS = [
  'subcategory',
  'manufacturer',
  'serialNumber',
  // 'location',
  'purchasePrice',
  'askingPrice',
  'purchaseDate',
  'notes',
]

const ALL_COLUMNS = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS]

const SAMPLE_ROWS = [
  {
    trackingType: 'bulk',
    name: 'Hydraulic Pump Assembly',
    category: 'Hydraulics',
    partNumber: 'HP-4500-A',
    conditionValue: 'Serviceable',
    quantity: '5',
    currency: 'INR',
    subcategory: 'Pumps',
    manufacturer: 'Honeywell',
    serialNumber: '',
    // location: 'Bay A-12',
    purchasePrice: '320.00',
    askingPrice: '450.00',
    purchaseDate: '2024-06-15',
    notes: 'Inspected and ready for install',
  },
  {
    trackingType: 'serialized',
    name: 'Hydraulic Actuator',
    category: 'Hydraulics',
    partNumber: 'HA-5500',
    conditionValue: 'Serviceable',
    quantity: '1',
    currency: 'INR',
    subcategory: 'Actuators',
    manufacturer: 'Parker',
    serialNumber: 'HA5500-SN001',
    purchasePrice: '1250.00',
    askingPrice: '1650.00',
    purchaseDate: '2024-08-12',
    notes: 'Recently inspected',
  },
]

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD']
const MAX_ERRORS_SHOWN = 20

const isBlank = (v) => String(v ?? '').trim() === ''

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

const isCsvFile = (file) => {
  const name = file.name?.toLowerCase() ?? ''
  return name.endsWith('.csv') || file.type === 'text/csv' || file.type === 'application/vnd.ms-excel'
}

const getImportFailureGuidance = (errors) => {
  const message = errors.join(' ')

  if (message.includes('serialNumber is only allowed for SERIALIZED items')) {
    return {
      description: 'A serial number was provided for a bulk item.',
      solution: 'Remove the serial number or change trackingType to "serialized".',
    }
  }

  if (message.includes('An inventory item with this serial number already exists')) {
    return {
      description: 'This serial number already exists in inventory.',
      solution: 'Use a unique serial number.',
    }
  }

  if (message.includes('serialNumber is required for SERIALIZED items')) {
    return {
      description: 'A serialized item is missing its serial number.',
      solution: 'Provide a serial number for this item.',
    }
  }

  if (message.includes('SERIALIZED item quantity must be exactly 1')) {
    return {
      description: 'A serialized item must have a quantity of exactly 1.',
      solution: 'Set the quantity to 1.',
    }
  }

  return {
    description: errors.join(', ') || 'The row could not be imported.',
    solution: 'Correct the reported issue and upload the CSV again.',
  }
}

const validateRows = (rows) => {
  const errors = []

  if (rows.length === 0) {
    errors.push('CSV has no data rows.')
    return errors
  }

  rows.forEach((row, index) => {
    const label = `Row ${index + 2}` // +1 header, +1 for 1-based
    const add = (msg) => errors.push(`${label}: ${msg}`)

    // 1. Tracking type
    const trackingType = String(row.trackingType ?? '').trim().toLowerCase()
    if (trackingType !== 'bulk' && trackingType !== 'serialized') {
      add('trackingType must be "bulk" or "serialized".')
    }

    // 2. Required text fields
    const requiredText = ['name', 'category', 'partNumber', 'conditionValue']
    requiredText.forEach((field) => {
      if (isBlank(row[field])) add(`${field} is required.`)
    })

    // 3. Serialized items require one serial number and quantity exactly one.
    const serialNumber = String(row.serialNumber ?? '').trim()
    if (trackingType === 'serialized') {
      if (!serialNumber) {
        add('serialNumber is required for serialized items.')
      } else if (serialNumber.length > 150) {
        add('serialNumber must be 150 characters or fewer.')
      }
    }

    // 4. Quantity: whole number >= 1; serialized items must have exactly one.
    const qtyText = String(row.quantity ?? '').trim()
    const qty = Number(qtyText)
    if (qtyText === '') {
      add('quantity is required.')
    } else if (trackingType === 'serialized' && qty !== 1) {
      add('Serialized item quantity must be exactly 1.')
    } else if (!Number.isInteger(qty) || qty < 1) {
      add('quantity must be a whole number of 1 or more.')
    }

    // 5. Currency
    const currency = String(row.currency ?? '').trim().toUpperCase()
    if (currency === '') {
      add('currency is required.')
    } else if (!CURRENCIES.includes(currency)) {
      add(`currency "${row.currency}" is not supported.`)
    }

    // 6. Optional prices: number >= 0
    ;['purchasePrice', 'askingPrice'].forEach((field) => {
      const text = String(row[field] ?? '').trim()
      if (text === '') return
      const num = Number(text)
      if (Number.isNaN(num) || num < 0) add(`${field} must be a number of 0 or more.`)
    })

    // 7. Optional date: YYYY-MM-DD
    const date = String(row.purchaseDate ?? '').trim()
    if (date !== '' && !isValidDate(date)) {
      add('purchaseDate must be a valid date in YYYY-MM-DD format.')
    }
  })

  return errors
}

// const validateSerializedRows = (rows) => {
//   const errors = []

//   rows.forEach((row, index) => {
//     const rowLabel = `Row ${index + 2}` // +1 for header row, +1 for 1-based numbering
//     const trackingType = String(row.trackingType ?? '').trim().toLowerCase()

//     if (trackingType !== 'bulk' && trackingType !== 'serialized') {
//       errors.push(`${rowLabel}: Tracking type must be "bulk" or "serialized"`)
//       return
//     }

//     if (trackingType !== 'serialized') return

//     const serialNumber = String(row.serialNumber ?? '').trim()
//     const quantity = Number(String(row.quantity ?? '').trim())

//     if (!serialNumber) {
//       errors.push(`${rowLabel}: Serial number is required for serialized items`)
//     }
//     if (!Number.isInteger(quantity) || quantity !== 1) {
//       errors.push(`${rowLabel}: Serialized item quantity must be 1`)
//     }
//   })

//   return errors
// }

const downloadTemplate = () => {
  const header = ALL_COLUMNS.join(',')
  const rows = SAMPLE_ROWS.map((sampleRow) =>
    ALL_COLUMNS.map((col) => {
      const value = String(sampleRow[col] ?? '')
      return value.includes(',') || value.includes('"') ? `"${value.replace(/"/g, '""')}"` : value
    }).join(',')
  )
  const blob = new Blob([`${header}\n${rows.join('\n')}\n`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'inventory-template.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export default function UploadCsv() {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const importMutation = useImportInventoryItems()
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState('')
  const [rowErrors, setRowErrors] = useState([])
  const [success, setSuccess] = useState('')
  const [parsedRows, setParsedRows] = useState(null)
  const [importReport, setImportReport] = useState(null)

  const handleFile = useCallback((file) => {
    setError('')
    setRowErrors([])
    setSuccess('')
    setImportReport(null)
    setParsedRows(null)
    setSelectedFile(null)
    setFileName('')

    if (!file) return

    if (!isCsvFile(file)) {
      setError('Only .csv files are allowed.')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('File must be 5 MB or smaller.')
      return
    }

    setFileName(file.name)

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.replace(/^\uFEFF/, '').trim(),
      complete: (results) => {
        if (results.errors?.length) {
          setError(results.errors[0]?.message || 'Failed to parse CSV.')
          return
        }

        const fields = (results.meta?.fields ?? []).map((f) => f.replace(/^\uFEFF/, '').trim())
        const missing = REQUIRED_COLUMNS.filter((col) => !fields.includes(col))

        if (missing.length > 0) {
          setError(`Missing required column(s): ${missing.join(', ')}`)
          return
        }

        const rows = results.data ?? []
        const validationErrors = validateRows(rows)
        if (validationErrors.length > 0) {
          setRowErrors(validationErrors)
          setError(
            `${validationErrors.length} validation error${validationErrors.length === 1 ? '' : 's'} found. Fix the CSV and upload again.`
          )
          return
        }

        setSelectedFile(file)
        setParsedRows(rows)
        setSuccess(`Parsed ${rows.length} row${rows.length === 1 ? '' : 's'} successfully. Ready to import.`)
      },
      error: (err) => {
        setError(err?.message || 'Failed to parse CSV.')
      },
    })
  }, [])

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    handleFile(file)
  }

  const onImport = async () => {
    if (!selectedFile || importMutation.isPending) return
    try {
      const result = await importMutation.mutateAsync(selectedFile)
      if (Number(result?.failureCount ?? 0) > 0) {
        setImportReport(result)
      } else {
        navigate('/inventory')
      }
    } catch {
      // Error toast handled by useImportInventoryItems
    }
  }

  return (
    <div>
      <Link
        to="/inventory"
        className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-[#6c5ce7]"
      >
        <ArrowLeft size={16} /> Back to Inventory
      </Link>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Upload CSV</h1>
          <p className="mt-1 text-sm text-slate-500">
            Import inventory items from a CSV file.
          </p>
        </div>
        {/* <button
          type="button"
          onClick={() => navigate('/inventory')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ChevronLeft className="size-4 text-slate-400" />
          Back to Inventory
        </button> */}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800">CSV File</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              .csv only, max 5 MB. Required headers must match the template.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6c5ce7] hover:text-[#5b4bd6]"
          >
            <Download className="size-4" />
            Download template
          </button>
        </div>

        <div
          onDragEnter={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            setDragging(false)
          }}
          onDrop={onDrop}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 transition-colors ${dragging
            ? 'border-[#6c5ce7] bg-[#6c5ce7]/5'
            : 'border-slate-200 bg-slate-50/50'
            }`}
        >
          <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-[#e9e6fb] text-[#6c5ce7]">
            <Upload className="size-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">
            Drag and drop your CSV here
          </p>
          <p className="mt-1 text-xs text-slate-500">or</p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-3 cursor-pointer rounded-xl bg-[#6c5ce7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6]"
          >
            Browse file
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>

        {fileName && (
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
            <FileSpreadsheet className="size-4 text-[#6c5ce7]" />
            <span className="font-medium">{fileName}</span>
            {parsedRows != null && (
              <span className="text-slate-400">· {parsedRows.length} rows</span>
            )}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <p className="font-medium">{error}</p>
            {rowErrors.length > 0 && (
              <ul className="mt-2 max-h-48 list-disc space-y-1 overflow-y-auto pl-5">
                {rowErrors.slice(0, MAX_ERRORS_SHOWN).map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
                {rowErrors.length > MAX_ERRORS_SHOWN && (
                  <li>...and {rowErrors.length - MAX_ERRORS_SHOWN} more</li>
                )}
              </ul>
            )}
          </div>
        )}

        {success && (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </p>
        )}

        {importReport && (
          <section className="mt-6 rounded-xl border border-slate-800 bg-[#08090b] p-5 text-white">
            <h2 className="text-base font-bold">Import Report</h2>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-lg bg-emerald-950/60 p-3 text-emerald-400">
                <p className="text-2xl font-semibold">{importReport.successCount ?? 0}</p>
                <p className="mt-2 text-xs">Imported</p>
              </div>
              <div className="rounded-lg bg-red-950/60 p-3 text-red-400">
                <p className="text-2xl font-semibold">{importReport.failureCount ?? 0}</p>
                <p className="mt-2 text-xs">Failed</p>
              </div>
            </div>

            {importReport.failed?.length > 0 && (
              <div className="mt-5 border-t border-slate-800 pt-5">
                <h3 className="text-sm font-bold">Failed rows</h3>
                <ul className="mt-3 divide-y divide-slate-800">
                  {importReport.failed.map((failure, index) => {
                    const errors = Array.isArray(failure.errors) ? failure.errors : []
                    const guidance = getImportFailureGuidance(errors)

                    return (
                      <li key={`${failure.row}-${index}`} className="py-4 first:pt-0 last:pb-0">
                        <p className="text-sm font-semibold text-red-400">Row {failure.row}</p>
                        <p className="mt-1 text-sm text-white">{guidance.description}</p>
                        <p className="mt-2 text-xs text-slate-300">
                          <span className="font-semibold">Solution:</span> {guidance.solution}
                        </p>
                        {errors.length > 0 && (
                          <details className="mt-2 text-xs text-slate-400">
                            <summary className="cursor-pointer">Technical details</summary>
                            <ul className="mt-1 list-disc pl-5">
                              {errors.map((message, errorIndex) => (
                                <li key={errorIndex}>{message}</li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </section>
        )}

        {selectedFile && parsedRows != null && (
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onImport}
              disabled={importMutation.isPending}
              className="rounded-xl bg-[#6c5ce7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {importMutation.isPending ? 'Importing…' : 'Import'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from '@headlessui/react'
import { ArrowLeft, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import FormField from '../../components/common/FormField'
import { useCustomersPage } from '../../hooks/useCustomers'
import { useCreateInvoice } from '../../hooks/useInvoices'
import { useInventoryItems } from '../../hooks/useInventory'
import { invoiceSchema } from '../../schemas/invoiceSchema'
import { inputClass } from '../../utils/helpers'
import AddCustomerModal from './AddCustomerModal'

const PAYMENT_METHODS = ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']
const GST_RATES = [
  { label: 'None', value: '0' },
  { label: 'GST 5%', value: '5' },
  { label: 'GST 12%', value: '12' },
  { label: 'GST 18%', value: '18' },
  { label: 'GST 28%', value: '28' },
  { label: 'GST 40%', value: '40' },
]

const getToday = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const date = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${date}`
}

const formatCurrency = (value) =>
  Number(value || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
  })

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100

function StockBadge({ quantity }) {
  const inStock = quantity > 0

  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        inStock
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-rose-100 text-rose-700'
      }`}
    >
      {inStock
        ? `${quantity.toLocaleString()} ${quantity === 1 ? 'unit' : 'units'}`
        : 'Out of stock'}
    </span>
  )
}

export default function AddInvoice() {
  const navigate = useNavigate()
  const createInvoice = useCreateInvoice()
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false)
  const [pendingCustomerId, setPendingCustomerId] = useState(null)
  const {
    data: customerData,
    isLoading: customersLoading,
    isError: customersError,
    error: customersQueryError,
    refetch: refetchCustomers,
  } = useCustomersPage({ page: 1, limit: 100 })
  const {
    data: inventoryData,
    isLoading: inventoryLoading,
    isError: inventoryError,
    error: inventoryQueryError,
    refetch: refetchInventory,
  } = useInventoryItems({ page: 1, limit: 100 })

  const allInventoryItems = useMemo(
    () => inventoryData?.items ?? [],
    [inventoryData?.items]
  )
  const customers = useMemo(
    () => (customerData?.items ?? []).filter((customer) => customer.isActive),
    [customerData?.items]
  )
  const inventoryItems = useMemo(
    () => allInventoryItems.filter((item) => item.isActive),
    [allInventoryItems]
  )

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      customerId: '',
      invoiceDate: getToday(),
      billingPhone: '',
      billingAddress: '',
      items: [
        {
          inventoryItemId: '',
          quantity: '1',
          unitPrice: '',
          taxPercent: '0',
        },
      ],
      paidAmount: '',
      paymentMethod: '',
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  })

  const selectedCustomerId = watch('customerId')
  const itemRows = watch('items')
  const paidAmount = Number(watch('paidAmount') || 0)
  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === selectedCustomerId
  )
  const getAvailableQty = (inventoryItemId) => {
    const inventoryItem = inventoryItems.find(
      (item) => String(item.id) === String(inventoryItemId)
    )
    return Number(inventoryItem?.quantityOnHand ?? 0)
  }

  useEffect(() => {
    setValue('billingPhone', selectedCustomer?.phone ?? '')
    setValue('billingAddress', selectedCustomer?.address ?? '')
  }, [selectedCustomer, setValue])

  useEffect(() => {
  if (!pendingCustomerId) return

  const customerExists = customers.some(
    (customer) => String(customer.id) === pendingCustomerId
  )

  if (customerExists) {
    setValue('customerId', pendingCustomerId, {
      shouldValidate: true,
      shouldDirty: true,
    })

    setPendingCustomerId(null)
  }
  }, [customers, pendingCustomerId, setValue])

  const selectedItemIds = new Set(
    itemRows
      .map((row) => row.inventoryItemId)
      .filter(Boolean)
  )
  const hasInactiveSelected = itemRows.some((row) =>
    allInventoryItems.some(
      (item) =>
        String(item.id) === String(row.inventoryItemId) && !item.isActive
    )
  )
  const hasUnavailableSelected = itemRows.some(
    (row) =>
      row.inventoryItemId &&
      !allInventoryItems.some(
        (item) => String(item.id) === String(row.inventoryItemId)
      )
  )
  const subtotal = itemRows.reduce((total, row) => {
    const quantity = Number(row.quantity)
    const unitPrice = Number(row.unitPrice)
    if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) {
      return total
    }
    return total + quantity * unitPrice
  }, 0)
  const totalTax = itemRows.reduce((total, row) => {
    const quantity = Number(row.quantity)
    const unitPrice = Number(row.unitPrice)
    const taxPercent = Number(row.taxPercent)
    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(unitPrice) ||
      !Number.isFinite(taxPercent)
    ) {
      return total
    }
    return total + round2((quantity * unitPrice * taxPercent) / 100)
  }, 0)
  const grandTotal = subtotal + totalTax
  const balance = Math.max(0, grandTotal - paidAmount)
  const hasOverQty = itemRows.some((row) => {
    const quantity = Number(row.quantity)
    return (
      Boolean(row.inventoryItemId) &&
      Number.isFinite(quantity) &&
      quantity > getAvailableQty(row.inventoryItemId)
    )
  })

  const handleItemChange = (index, inventoryItemId) => {
    setValue(`items.${index}.inventoryItemId`, inventoryItemId, {
      shouldValidate: true,
    })

    const selectedItem = inventoryItems.find(
      (item) => String(item.id) === inventoryItemId
    )
    setValue(
      `items.${index}.unitPrice`,
      selectedItem?.askingPrice == null
        ? ''
        : String(selectedItem.askingPrice),
      { shouldValidate: true }
    )
  }

  const handleCustomerModalClose = () => {
    setIsAddCustomerOpen(false)
    setValue('customerId', '')
  }

  const handleCustomerCreated = async (newCustomer) => {
    setIsAddCustomerOpen(false)
    setPendingCustomerId(String(newCustomer.id))
    await refetchCustomers()
    toast.success('New customer created successfully')
  }

  const onSubmit = async (values) => {
    const inventoryCheck = await refetchInventory()
    if (inventoryCheck.isError) {
      toast.error(
        inventoryCheck.error?.message || 'Unable to verify inventory status'
      )
      return
    }

    const currentItems = inventoryCheck.data?.items ?? []
    const selectedItems = values.items.map((row) =>
      currentItems.find(
        (item) => String(item.id) === String(row.inventoryItemId)
      )
    )
    if (selectedItems.some((item) => !item)) {
      toast.error('A selected item is no longer available. Choose an active item.')
      return
    }
    if (selectedItems.some((item) => !item.isActive)) {
      toast.error('Inactive items cannot be invoiced. Remove or reactivate the item.')
      return
    }

    const hasOverQty = values.items.some((item) => {
      const quantity = Number(item.quantity)
      const currentItem = selectedItems.find(
        (inventoryItem) =>
          String(inventoryItem.id) === String(item.inventoryItemId)
      )
      return (
        Number.isFinite(quantity) &&
        quantity > Number(currentItem?.quantityOnHand ?? 0)
      )
    })

    if (hasOverQty) {
      toast.error('Quantity exceeds available stock')
      return
    }

    const received = Number(values.paidAmount || 0)
    const payload = {
      customerId: Number(values.customerId),
      invoiceDate: values.invoiceDate,
      items: values.items.map((item) => ({
        inventoryItemId: Number(item.inventoryItemId),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        taxPercent: Number(item.taxPercent),
      })),
      paidAmount: received,
    }

    const billingPhone = values.billingPhone.trim()
    const billingAddress = values.billingAddress.trim()
    if (billingPhone) payload.billingPhone = billingPhone
    if (billingAddress) payload.billingAddress = billingAddress

    if (received > 0) {
      payload.paymentMethod = values.paymentMethod
    }

    try {
      await createInvoice.mutateAsync(payload)
      navigate('/invoices')
    } catch {
      return
    }
  }

  const lookupError =
    customersError || inventoryError
      ? customersQueryError?.message ||
        inventoryQueryError?.message ||
        'Unable to load invoice options'
      : ''
  const lookupLoading = customersLoading || inventoryLoading
  const isSaving = createInvoice.isPending
  const customerRegistration = register('customerId')

  return (
    <div>
      <Link
        to="/invoices"
        className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-[#6c5ce7]"
      >
        <ArrowLeft size={16} /> Back to Invoices
      </Link>

      <h1 className="text-2xl font-bold text-slate-800">Add Invoice</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Enter invoice details and items
      </p>

      {lookupError && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          {lookupError}
        </p>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="mb-4 text-lg font-bold text-slate-800">
          Invoice Information
        </h2>

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          <FormField
            label="Customer"
            required
            error={errors.customerId}
          >
          <select
            className={inputClass(errors.customerId)}
            disabled={lookupLoading || customersError}
            {...customerRegistration}
            onChange={(event) => {
              if (event.target.value === '__add_customer__') {
                setIsAddCustomerOpen(true)
                setValue('customerId', '')
                return
              }

              customerRegistration.onChange(event)
            }}
          >
            {/* First option should be empty */}
            <option value="">
              {lookupLoading ? 'Loading customers...' : 'Select customer'}
            </option>

            {/* Add customer option */}
            <option value="__add_customer__">
              + Add Customer/Party
            </option>

            {/* Existing customers */}
            {customers.map((customer) => (
              <option key={customer.id} value={String(customer.id)}>
                {customer.name}
              </option>
            ))}
          </select>
          </FormField>

          <FormField
            label="Invoice Date"
            required
            error={errors.invoiceDate}
          >
            <input
              type="date"
              className={inputClass(errors.invoiceDate)}
              {...register('invoiceDate')}
            />
          </FormField>

          <FormField label="Phone" error={errors.billingPhone}>
            <input
              placeholder="Select a customer"
              maxLength={30}
              className={inputClass(errors.billingPhone)}
              {...register('billingPhone')}
            />
          </FormField>

          <FormField
            label="Billing Address"
            error={errors.billingAddress}
            className="md:col-span-2"
          >
            <textarea
              rows={3}
              placeholder="Select a customer"
              maxLength={500}
              className={inputClass(errors.billingAddress)}
              {...register('billingAddress')}
            />
          </FormField>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Items</h2>
              <p className="mt-1 text-xs text-slate-500">
                Add one or more invoice items
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                append({
                  inventoryItemId: '',
                  quantity: '1',
                  unitPrice: '',
                  taxPercent: '0',
                })
              }
              disabled={lookupLoading || inventoryError}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6c5ce7] px-4 py-2 text-sm font-semibold text-[#6c5ce7] hover:bg-[#f4f2ff] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus size={16} /> Add Item
            </button>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[1130px]">
              <div className="grid grid-cols-[minmax(230px,2fr)_130px_100px_130px_130px_130px_140px_52px] gap-3 border-b border-slate-100 pb-3 text-xs font-semibold uppercase text-slate-400">
                <span>Item</span>
                <span>Available Stock</span>
                <span>Qty</span>
                <span>Price</span>
                <span className="col-span-2 text-center">
                  TAX
                  <span className="mt-1 flex justify-between text-[10px] font-medium normal-case text-slate-400">
                    <span>in (%)</span>
                    <span>in (₹)</span>
                  </span>
                </span>
                <span>Amount</span>
                <span />
              </div>

              <div className="divide-y divide-slate-100">
                {fields.map((field, index) => {
                  const row = itemRows[index] ?? {}
                  const quantity = Number(row.quantity)
                  const unitPrice = Number(row.unitPrice)
                  const amount =
                    Number.isFinite(quantity) && Number.isFinite(unitPrice)
                      ? quantity * unitPrice
                      : 0
                  const taxPercent = Number(row.taxPercent)
                  const taxAmount =
                    Number.isFinite(quantity) &&
                    Number.isFinite(unitPrice) &&
                    Number.isFinite(taxPercent)
                      ? round2((quantity * unitPrice * taxPercent) / 100)
                      : 0
                  const itemError = errors.items?.[index]
                  const available = getAvailableQty(row.inventoryItemId)
                  const selectedInventoryItem = allInventoryItems.find(
                    (item) => String(item.id) === String(row.inventoryItemId)
                  )
                  const isOverQty =
                    Boolean(row.inventoryItemId) &&
                    Number.isFinite(quantity) &&
                    quantity > available

                  return (
                    <div
                      key={field.id}
                      className="grid grid-cols-[minmax(230px,2fr)_130px_100px_130px_130px_130px_140px_52px] gap-3 py-4"
                    >
                      <div>
                        <Controller
                          control={control}
                          name={`items.${index}.inventoryItemId`}
                          render={({ field }) => (
                            <Listbox
                              value={field.value ?? ''}
                              onChange={(inventoryItemId) => {
                                field.onChange(inventoryItemId)
                                handleItemChange(index, inventoryItemId)
                              }}
                              disabled={lookupLoading || inventoryError}
                            >
                              <div className="relative">
                                <ListboxButton
                                  ref={field.ref}
                                  onBlur={field.onBlur}
                                  className={`${inputClass(itemError?.inventoryItemId)} flex items-center gap-2 text-left disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400`}
                                >
                                  {selectedInventoryItem ? (
                                    <span className="min-w-0 flex-1 truncate">
                                      {selectedInventoryItem.name}
                                      {!selectedInventoryItem.isActive && ' (Inactive)'}
                                    </span>
                                  ) : (
                                    <span className="min-w-0 flex-1 text-slate-500">
                                      {lookupLoading
                                        ? 'Loading items...'
                                        : 'Select item'}
                                    </span>
                                  )}
                                  <ChevronDown
                                    size={16}
                                    className="shrink-0 text-slate-500"
                                    aria-hidden="true"
                                  />
                                </ListboxButton>
                                <ListboxOptions
                                  anchor="bottom"
                                  className="z-50 mt-1 max-h-60 w-[var(--button-width)] min-w-[360px] overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl focus:outline-none"
                                >
                                  <ListboxOption
                                    value=""
                                    className="group flex cursor-pointer items-center rounded-lg px-3 py-2 text-left text-sm text-slate-500 data-[focus]:bg-[#6c5ce7] data-[focus]:text-white"
                                  >
                                    Select item
                                  </ListboxOption>
                                  {inventoryItems.length === 0 ? (
                                    <p className="px-3 py-2 text-sm text-slate-500">
                                      No active inventory items
                                    </p>
                                  ) : (
                                    inventoryItems.map((item) => {
                                      const itemId = String(item.id)
                                      const availableQty = Number(
                                        item.quantityOnHand ?? 0
                                      )
                                      const isUsed =
                                        selectedItemIds.has(itemId) &&
                                        itemId !== row.inventoryItemId

                                      return (
                                        <ListboxOption
                                          key={item.id}
                                          value={itemId}
                                          disabled={isUsed}
                                          className="group grid cursor-pointer grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-800 data-[focus]:bg-[#6c5ce7] data-[focus]:text-white data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
                                        >
                                          <span className="min-w-0 truncate">
                                            {item.name}
                                          </span>
                                          <StockBadge quantity={availableQty} />
                                          <span className="whitespace-nowrap text-right font-medium">
                                            {item.askingPrice == null
                                              ? '—'
                                              : formatCurrency(item.askingPrice)}
                                          </span>
                                        </ListboxOption>
                                      )
                                    })
                                  )}
                                </ListboxOptions>
                              </div>
                            </Listbox>
                          )}
                        />
                        {itemError?.inventoryItemId && (
                          <p className="mt-1 text-xs text-red-500">
                            {itemError.inventoryItemId.message}
                          </p>
                        )}
                        {selectedInventoryItem && !selectedInventoryItem.isActive && (
                          <p className="mt-1 text-xs text-red-500" role="alert">
                            This item is inactive. Remove it or reactivate it before invoicing.
                          </p>
                        )}
                        {row.inventoryItemId && !selectedInventoryItem && (
                          <p className="mt-1 text-xs text-red-500" role="alert">
                            This item is no longer available. Select another item.
                          </p>
                        )}
                      </div>

                      <div>
                        <span
                          className={`flex h-[42px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium ${
                            row.inventoryItemId
                              ? available > 0
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                              : 'text-slate-400'
                          }`}
                          aria-label={
                            row.inventoryItemId
                              ? `${available.toLocaleString()} ${available === 1 ? 'unit' : 'units'} available`
                              : 'No item selected'
                          }
                        >
                          {row.inventoryItemId
                            ? `${available.toLocaleString()} ${available === 1 ? 'unit' : 'units'}`
                            : '—'}
                        </span>
                      </div>

                      <div>
                        <input
                          type="number"
                          min="1"
                          max={available}
                          step="1"
                          className={inputClass(itemError?.quantity || isOverQty)}
                          {...register(`items.${index}.quantity`)}
                        />
                        {itemError?.quantity && (
                          <p className="mt-1 text-xs text-red-500">
                            {itemError.quantity.message}
                          </p>
                        )}
                        {isOverQty && (
                          <p className="mt-1 text-xs text-red-500">
                            Quantity exceeds available stock. Maximum {available} unit
                            {available === 1 ? '' : 's'} allowed.
                          </p>
                        )}
                      </div>

                      <div>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className={inputClass(itemError?.unitPrice)}
                          {...register(`items.${index}.unitPrice`)}
                        />
                        {itemError?.unitPrice && (
                          <p className="mt-1 text-xs text-red-500">
                            {itemError.unitPrice.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <select
                          className={`${inputClass(itemError?.taxPercent)} min-w-[120px]`}
                          {...register(`items.${index}.taxPercent`)}
                        >
                          {GST_RATES.map((rate) => (
                            <option key={rate.value} value={rate.value}>
                              {rate.label}
                            </option>
                          ))}
                        </select>
                        {itemError?.taxPercent && (
                          <p className="mt-1 text-xs text-red-500">
                            {itemError.taxPercent.message}
                          </p>
                        )}
                      </div>

                      <input
                        readOnly
                        value={formatCurrency(taxAmount)}
                        className="h-[42px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 outline-none"
                      />

                      <input
                        readOnly
                        value={formatCurrency(amount)}
                        className="h-[42px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        aria-label={`Remove item ${index + 1}`}
                        className="flex h-[42px] items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {errors.items?.message && (
            <p className="mt-2 text-xs text-red-500">{errors.items.message}</p>
          )}
          {errors.items?.root?.message && (
            <p className="mt-2 text-xs text-red-500">
              {errors.items.root.message}
            </p>
          )}
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <h2 className="mb-4 text-lg font-bold text-slate-800">Payment</h2>

          <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
            <FormField label="Subtotal">
              <input
                readOnly
                value={formatCurrency(subtotal)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 outline-none"
              />
            </FormField>

            <FormField label="Total Tax">
              <input
                readOnly
                value={formatCurrency(totalTax)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 outline-none"
              />
            </FormField>

            <FormField label="Grand Total">
              <input
                readOnly
                value={formatCurrency(grandTotal)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none"
              />
            </FormField>

            <FormField label="Received" error={errors.paidAmount}>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                className={inputClass(errors.paidAmount)}
                {...register('paidAmount')}
              />
            </FormField>

            <FormField label="Balance">
              <input
                readOnly
                value={formatCurrency(balance)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none"
              />
            </FormField>

            {paidAmount > 0 && (
              <FormField
                label="Payment Method"
                required
                error={errors.paymentMethod}
              >
                <select
                  className={inputClass(errors.paymentMethod)}
                  {...register('paymentMethod')}
                >
                  <option value="">Select payment method</option>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/invoices')}
            className="rounded-lg border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              isSaving ||
              lookupLoading ||
              customersError ||
              inventoryError ||
              hasOverQty ||
              hasInactiveSelected ||
              hasUnavailableSelected
            }
            className="rounded-lg bg-[#6c5ce7] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5b4bd6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : 'Save Invoice'}
          </button>
        </div>
      </form>

      <AddCustomerModal
        open={isAddCustomerOpen}
        onClose={handleCustomerModalClose}
        onCreated={handleCustomerCreated}
      />
    </div>
  )
}

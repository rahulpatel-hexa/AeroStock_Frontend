import { z } from 'zod'

const requiredNumber = (message) =>
  z
    .string()
    .trim()
    .min(1, message)
    .refine((value) => Number.isFinite(Number(value)), 'Enter a valid number')

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100

const invoiceItemSchema = z.object({
  inventoryItemId: z.string().trim().min(1, 'Select an item'),
  quantity: requiredNumber('Enter a quantity').refine(
    (value) => Number.isSafeInteger(Number(value)) && Number(value) >= 1,
    'Quantity must be a whole number of at least 1'
  ),
  unitPrice: requiredNumber('Enter a price').refine(
    (value) => Number(value) >= 0,
    'Price cannot be negative'
  ),
  taxPercent: z.enum(['0', '5', '12', '18', '28', '40']),
})

export const invoiceSchema = z
  .object({
    customerId: z.string().trim().min(1, 'Select a customer'),
    invoiceDate: z
      .string()
      .trim()
      .min(1, 'Invoice date is required')
      .refine(
        (value) => /^\d{4}-\d{2}-\d{2}$/.test(value),
        'Enter a valid invoice date'
      ),
    billingPhone: z
      .string()
      .trim()
      .max(30, 'Phone must be at most 30 characters')
      .refine(
        (value) => !value || (/^(?=.*\d)\+?[0-9 ]*$/.test(value)),
        'Enter a valid phone number'
      ),
    billingAddress: z
      .string()
      .trim()
      .max(500, 'Billing address must be at most 500 characters'),
    items: z.array(invoiceItemSchema).min(1, 'Add at least one item'),
    paidAmount: z
      .string()
      .trim()
      .refine(
        (value) => !value || Number.isFinite(Number(value)),
        'Enter a valid amount'
      )
      .refine(
        (value) => !value || Number(value) >= 0,
        'Received amount cannot be negative'
      ),
    paymentMethod: z
      .enum(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'])
      .optional()
      .or(z.literal('')),
  })
  .superRefine((values, context) => {
    const selectedIds = new Set()

    values.items.forEach((item, index) => {
      if (!item.inventoryItemId) return

      if (selectedIds.has(item.inventoryItemId)) {
        context.addIssue({
          code: 'custom',
          path: ['items', index, 'inventoryItemId'],
          message: 'This item has already been added',
        })
      }

      selectedIds.add(item.inventoryItemId)
    })

    const grandTotal = values.items.reduce((total, item) => {
      const quantity = Number(item.quantity)
      const unitPrice = Number(item.unitPrice)
      const taxPercent = Number(item.taxPercent)

      if (
        !Number.isFinite(quantity) ||
        !Number.isFinite(unitPrice) ||
        !Number.isFinite(taxPercent)
      ) {
        return total
      }

      const taxableAmount = quantity * unitPrice
      const taxAmount = round2((taxableAmount * taxPercent) / 100)
      return total + taxableAmount + taxAmount
    }, 0)
    const paidAmount = Number(values.paidAmount || 0)

    if (paidAmount > grandTotal) {
      context.addIssue({
        code: 'custom',
        path: ['paidAmount'],
        message: 'Received amount cannot exceed the grand total',
      })
    }

    if (paidAmount > 0 && !values.paymentMethod) {
      context.addIssue({
        code: 'custom',
        path: ['paymentMethod'],
        message: 'Select a payment method',
      })
    }
  })

import { z } from 'zod'

export const customerSchema = z.object({
  name: z.string().trim().min(2, 'Minimum 2 characters').max(100, 'Maximum 100 characters'),
  phone: z
    .string()
    .trim()
    .refine((v) => !v || /^[+\d][\d\s\-()]{6,19}$/.test(v), 'Enter a valid phone number'),
  address: z.string().trim().max(500, 'Maximum 500 characters'),
  gstin: z
    .string()
    .trim()
    .refine(
      (v) =>
        !v ||
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(v.toUpperCase()),
      'Enter a valid GSTIN'
    ),
})

export const createCustomerSchema = customerSchema
export const editCustomerSchema = customerSchema

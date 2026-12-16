import { z } from 'zod'

const gstinPattern =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/

const companyFields = {
  name: z.string().trim().min(2, 'Minimum 2 characters').max(150, 'Maximum 150 characters'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email')
    .max(255, 'Maximum 255 characters'),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (value) => !value || (value.length === 15 && gstinPattern.test(value)),
      'Enter a valid 15-character GSTIN'
    ),
  phone: z
    .string()
    .trim()
    .refine((value) => !value || /^(\+91)?[0-9]{10}$/.test(value), 'Enter 10 digits or +91 followed by 10 digits'),
  address: z.string().trim().max(500, 'Maximum 500 characters'),
  pincode: z
    .string()
    .trim()
    .refine((value) => !value || /^[1-9][0-9]{5}$/.test(value), 'Enter a 6-digit pincode not starting with 0'),
}

export const createCompanySchema = z.object({
  ...companyFields,
  password: z
    .string()
    .min(8, 'Minimum 8 characters')
    .max(72, 'Maximum 72 characters')
    .regex(/[A-Za-z]/, 'Must contain at least 1 letter')
    .regex(/[0-9]/, 'Must contain at least 1 number'),
})

export const editCompanySchema = z.object({
  ...companyFields,
  password: z
    .string()
    .max(72, 'Maximum 72 characters')
    .refine((value) => !value || value.length >= 8, 'Minimum 8 characters')
    .refine((value) => !value || /[A-Za-z]/.test(value), 'Must contain at least 1 letter')
    .refine((value) => !value || /[0-9]/.test(value), 'Must contain at least 1 number'),
})

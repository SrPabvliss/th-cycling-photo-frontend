import { z } from 'zod'

import type { BillingIdType } from '../types/responses/billing-account.response'
import type { BillingIdOrigin } from '../utils/billing-identification'

export interface IBillingAccountFormData {
  idType: BillingIdType
  idNumber: string
  legalName: string
  email: string
  address: string
  consent: boolean
}

export const BILLING_ID_ORIGIN_OPTIONS: { label: string; value: BillingIdOrigin }[] = [
  { label: 'Ecuador', value: 'ecuador' },
  { label: 'Otro país', value: 'foreign' },
]

/** How a saved identification reads, and how the organizer chooses its kind. */
export const BILLING_ID_TYPE_LABELS: Record<BillingIdType, string> = {
  national_id: 'Cédula',
  ruc: 'RUC',
  passport: 'Pasaporte',
  foreign_id: 'Documento de otro país',
}

/** The buyer chooses among their own documents. */
export const BILLING_ID_TYPE_BUYER_LABELS: Record<BillingIdType, string> = {
  ...BILLING_ID_TYPE_LABELS,
  foreign_id: 'Documento de mi país',
}

export const ID_NUMBER_PLACEHOLDERS: Record<BillingIdType, string> = {
  national_id: '10 dígitos',
  ruc: '13 dígitos',
  passport: 'Letras y números',
  foreign_id: 'Como aparece en tu documento',
}

export const ID_NUMBER_FORMAT_MESSAGES: Record<BillingIdType, string> = {
  national_id: 'La cédula tiene 10 dígitos.',
  ruc: 'El RUC tiene 13 dígitos.',
  passport: 'El pasaporte lleva hasta 20 letras o números.',
  foreign_id: 'Escribe hasta 20 letras o números; puede llevar puntos y guiones.',
}

export const ID_NUMBER_HINTS: Partial<Record<BillingIdType, string>> = {
  foreign_id: 'Cédula, DNI, RUT u otro documento de identidad de tu país.',
}

export const billingAccountFieldValidators = {
  legalName: z
    .string()
    .trim()
    .min(1, 'Escribe el nombre o la razón social')
    .max(300, 'Máximo 300 caracteres')
    .regex(/^[^\r\n]*$/, 'Escríbelo en una sola línea'),
  email: z.string().trim().min(1, 'Escribe el correo').email('Escribe un correo válido').max(255),
  address: z.string().max(300, 'Máximo 300 caracteres'),
  consent: z.literal(true, { error: 'Acepta recibir tu factura electrónica para continuar' }),
}

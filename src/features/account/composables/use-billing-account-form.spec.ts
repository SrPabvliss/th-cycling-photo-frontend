import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'

import type { IBillingServerError } from '../utils/billing-server-error'
import { useBillingAccountForm, type IBillingAccountFormOptions } from './use-billing-account-form'

const calls: string[] = []
const recordConsent = vi.fn(async () => void calls.push('consent'))
const createAccount = vi.fn(async (_request: unknown) => {
  calls.push('create')
  return { id: 'ba-new' }
})

vi.mock('./mutations/use-record-invoice-consent', () => ({
  useRecordInvoiceConsent: () => ({ mutateAsync: recordConsent, isPending: ref(false) }),
}))
vi.mock('./mutations/use-create-billing-account', () => ({
  useCreateBillingAccount: () => ({ mutateAsync: createAccount, isPending: ref(false) }),
}))

afterEach(() => {
  calls.length = 0
  recordConsent.mockReset().mockImplementation(async () => void calls.push('consent'))
  createAccount.mockReset().mockImplementation(async () => {
    calls.push('create')
    return { id: 'ba-new' }
  })
})

const PREFILL = { legalName: 'Juan Pérez', email: 'juan@correo.com' }

function setup(extra: Partial<IBillingAccountFormOptions> = {}) {
  const onSaved = vi.fn()
  const onSubmit = vi.fn()
  const serverError = ref<IBillingServerError | null>(null)
  let api!: ReturnType<typeof useBillingAccountForm>
  mount(
    defineComponent({
      setup() {
        api = useBillingAccountForm({
          mode: 'create',
          needsConsent: false,
          prefill: PREFILL,
          serverError: () => serverError.value,
          onSaved,
          onSubmit,
          ...extra,
        })
        return () => null
      },
    }),
  )
  return { api, onSaved, onSubmit, serverError }
}

describe('useBillingAccountForm', () => {
  it('starts from the profile when there is nothing saved', () => {
    const { api } = setup()

    expect(api.form.state.values).toEqual({
      idType: 'national_id',
      idNumber: '',
      legalName: 'Juan Pérez',
      email: 'juan@correo.com',
      address: '',
      consent: false,
    })
  })

  it('records the consent first, then saves the account with clean values', async () => {
    const { api, onSaved } = setup({ needsConsent: true })
    api.form.setFieldValue('idNumber', ' 1710034065 ')
    api.form.setFieldValue('legalName', '  Juan Pérez ')
    api.form.setFieldValue('address', '   ')

    await api.form.handleSubmit()
    await flushPromises()

    expect(calls).toEqual(['consent', 'create'])
    expect(createAccount).toHaveBeenCalledWith({
      idType: 'national_id',
      idNumber: '1710034065',
      legalName: 'Juan Pérez',
      email: 'juan@correo.com',
    })
    expect(onSaved).toHaveBeenCalledWith('ba-new')
  })

  it('asks no consent when it was already given, nor when correcting or editing', () => {
    expect(setup({ needsConsent: false }).api.asksConsent).toBe(false)
    expect(setup({ needsConsent: true, mode: 'correct' }).api.asksConsent).toBe(false)
    expect(setup({ needsConsent: true, mode: 'edit' }).api.asksConsent).toBe(false)
    expect(setup({ needsConsent: true }).api.asksConsent).toBe(true)
  })

  it('hands the request over when correcting, without saving anything', async () => {
    const initial = {
      idType: 'ruc' as const,
      idNumber: '1790012345001',
      legalName: 'Bicicletas SA',
      email: 'facturas@bicis.com',
      address: 'Av. Amazonas',
    }
    const { api, onSubmit } = setup({ mode: 'correct', initial })

    await api.form.handleSubmit()

    expect(createAccount).not.toHaveBeenCalled()
    expect(onSubmit).toHaveBeenCalledWith(initial)
  })

  it('puts a rejected identification under the number and anything else in the alert', async () => {
    const { api, serverError } = setup({ mode: 'correct' })

    serverError.value = {
      message: 'RUC no registrado',
      messageKey: 'billing.identification_invalid',
      fields: null,
    }
    expect(api.idNumberError.value).toBe('RUC no registrado')
    expect(api.alertError.value).toBeNull()

    serverError.value = { message: 'Ya no se puede corregir', messageKey: null, fields: null }
    expect(api.idNumberError.value).toBeNull()
    expect(api.alertError.value).toBe('Ya no se puede corregir')
  })

  it('says what failed when saving does not go through', async () => {
    createAccount.mockRejectedValueOnce(new Error('offline'))
    const { api, onSaved } = setup()
    api.form.setFieldValue('idNumber', '1710034065')

    await api.form.handleSubmit()
    await flushPromises()

    expect(onSaved).not.toHaveBeenCalled()
    expect(api.alertError.value).toBe(
      'No pudimos guardar tus datos de facturación. Intenta de nuevo.',
    )
  })

  it('checks and hints the number by the kind of identification', () => {
    const { api } = setup()

    expect(api.idNumberPlaceholder.value).toBe('10 dígitos')
    expect(api.idNumberInputMode.value).toBe('numeric')
    expect(api.idNumberHint.value).toBeUndefined()
    expect(api.idNumberValidator({ value: '171003406' })).toBe('La cédula tiene 10 dígitos.')
    expect(api.idNumberValidator({ value: '1710034065' })).toBeUndefined()

    api.selectIdType('ruc')
    expect(api.idNumberPlaceholder.value).toBe('13 dígitos')
    expect(api.idNumberInputMode.value).toBe('numeric')
    expect(api.idNumberValidator({ value: '1710034065' })).toBe('El RUC tiene 13 dígitos.')
    expect(api.idNumberValidator({ value: '1790012345001' })).toBeUndefined()

    api.selectIdType('passport')
    expect(api.idNumberPlaceholder.value).toBe('Letras y números')
    expect(api.idNumberInputMode.value).toBe('text')
    expect(api.idNumberHint.value).toBeUndefined()
    expect(api.idNumberValidator({ value: 'A'.repeat(21) })).toBe(
      'El pasaporte lleva hasta 20 letras o números.',
    )
    expect(api.idNumberValidator({ value: 'a'.repeat(20) })).toBeUndefined()

    api.selectIdType('foreign_id')
    expect(api.idNumberPlaceholder.value).toBe('Como aparece en tu documento')
    expect(api.idNumberInputMode.value).toBe('text')
    expect(api.idNumberHint.value).toBe(
      'Cédula, DNI, RUT u otro documento de identidad de tu país.',
    )
    expect(api.idNumberValidator({ value: '1'.repeat(21) })).toBe(
      'Escribe hasta 20 letras o números; puede llevar puntos y guiones.',
    )
    expect(api.idNumberValidator({ value: '12/345' })).toContain('Escribe hasta 20')
    expect(api.idNumberValidator({ value: 'muñoz' })).toContain('Escribe hasta 20')
    expect(api.idNumberValidator({ value: ' 12.345.678-k ' })).toBeUndefined()
    expect(api.idNumberValidator({ value: '1 '.repeat(20) })).toBeUndefined()
  })

  describe('where the document is from', () => {
    it('offers the kinds of the origin, and each origin starts on its own kind', () => {
      const { api } = setup()
      expect(api.origin.value).toBe('ecuador')
      expect(api.idTypes.value).toEqual(['national_id', 'ruc'])

      api.selectOrigin('foreign')
      expect(api.idType.value).toBe('foreign_id')
      expect(api.idTypes.value).toEqual(['passport', 'foreign_id'])

      api.selectOrigin('ecuador')
      expect(api.idType.value).toBe('national_id')
    })

    it('keeps the kind when the origin chosen is the one it already has', () => {
      const { api } = setup()
      api.selectIdType('ruc')

      api.selectOrigin('ecuador')

      expect(api.idType.value).toBe('ruc')
    })

    it('keeps the number when the origin changes', () => {
      const { api } = setup()
      api.form.setFieldValue('idNumber', '12345678')

      api.selectOrigin('foreign')

      expect(api.form.state.values.idNumber).toBe('12345678')
    })

    it('opens on the origin of the saved identification', () => {
      const saved = { idNumber: 'X1', legalName: 'Ana', email: 'ana@correo.com' }
      const open = (idType: 'national_id' | 'ruc' | 'passport' | 'foreign_id') =>
        setup({
          mode: 'edit',
          initial: { ...saved, idType },
          defaultCountryIso: () => 'EC',
        }).api

      expect(open('national_id').origin.value).toBe('ecuador')
      expect(open('ruc').origin.value).toBe('ecuador')
      expect(open('passport').origin.value).toBe('foreign')
      expect(open('foreign_id').origin.value).toBe('foreign')
      expect(open('foreign_id').idType.value).toBe('foreign_id')
    })

    it('starts a buyer of another country on the document of their country', () => {
      expect(setup({ defaultCountryIso: () => 'CO' }).api.idType.value).toBe('foreign_id')
      expect(setup({ defaultCountryIso: () => 'EC' }).api.idType.value).toBe('national_id')
      expect(setup({ defaultCountryIso: () => null }).api.idType.value).toBe('national_id')
    })

    it('takes the country of a profile that arrives late, while nothing was touched', async () => {
      const iso = ref<string | null>(null)
      const { api } = setup({ defaultCountryIso: () => iso.value })
      expect(api.idType.value).toBe('national_id')

      iso.value = 'CL'
      await flushPromises()

      expect(api.idType.value).toBe('foreign_id')
      expect(api.form.state.isDirty).toBe(false)
    })

    it('never changes what the person chose or typed when the profile arrives late', async () => {
      const iso = ref<string | null>(null)
      const chose = setup({ defaultCountryIso: () => iso.value }).api
      chose.selectIdType('ruc')
      const typed = setup({ defaultCountryIso: () => iso.value }).api
      typed.form.setFieldValue('idNumber', '17')
      const wentBack = setup({ defaultCountryIso: () => iso.value }).api
      wentBack.selectOrigin('ecuador')

      iso.value = 'CL'
      await flushPromises()

      expect(chose.idType.value).toBe('ruc')
      expect(typed.idType.value).toBe('national_id')
      expect(wentBack.idType.value).toBe('national_id')
    })

    it('leaves a saved identification alone when the profile arrives late', async () => {
      const iso = ref<string | null>(null)
      const { api } = setup({
        mode: 'edit',
        initial: { idType: 'ruc', idNumber: '1790012345001', legalName: 'A', email: 'a@b.co' },
        defaultCountryIso: () => iso.value,
      })

      iso.value = 'CL'
      await flushPromises()

      expect(api.idType.value).toBe('ruc')
    })
  })

  it('sends a document of another country in capitals, with its dots and hyphens', async () => {
    const { api } = setup({ defaultCountryIso: () => 'CL' })
    api.form.setFieldValue('idNumber', ' 12.345.678-k ')

    await api.form.handleSubmit()
    await flushPromises()

    expect(createAccount).toHaveBeenCalledWith(
      expect.objectContaining({ idType: 'foreign_id', idNumber: '12.345.678-K' }),
    )
  })

  it('stops showing a rejected identification once the kind changes, until another answer', async () => {
    const { api, serverError } = setup({ mode: 'correct' })
    serverError.value = {
      message: 'La cédula no es válida',
      messageKey: 'billing.identification_invalid',
      fields: null,
    }
    expect(api.idNumberError.value).toBe('La cédula no es válida')

    api.selectOrigin('foreign')
    expect(api.idNumberError.value).toBeNull()
    expect(api.alertError.value).toBeNull()

    serverError.value = { ...serverError.value }
    expect(api.idNumberError.value).toBe('La cédula no es válida')
  })

  it('stops showing the identification its own save was refused for once the kind changes', async () => {
    createAccount.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        data: {
          error: {
            message: 'La cédula no es válida',
            messageKey: 'billing.identification_invalid',
          },
        },
      },
    })
    const { api } = setup()
    api.form.setFieldValue('idNumber', '1710034060')
    await api.form.handleSubmit()
    await flushPromises()
    expect(api.idNumberError.value).toBe('La cédula no es válida')

    api.selectOrigin('foreign')

    expect(api.idNumberError.value).toBeNull()
    expect(api.form.state.values.idNumber).toBe('1710034060')
  })
})

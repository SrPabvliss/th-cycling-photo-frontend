import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import BillingCorrectionForm from './BillingCorrectionForm.vue'

const createAccount = vi.fn()

vi.mock('@/features/account/composables/mutations/use-record-invoice-consent', () => ({
  useRecordInvoiceConsent: () => ({ mutateAsync: vi.fn(), isPending: ref(false) }),
}))
vi.mock('@/features/account/composables/mutations/use-create-billing-account', () => ({
  useCreateBillingAccount: () => ({ mutateAsync: createAccount, isPending: ref(false) }),
}))

const initial = {
  idType: 'ruc' as const,
  idNumber: '1790012345001',
  legalName: 'Bicicletas SA',
  email: 'facturas@bicis.com',
  address: 'Av. Amazonas',
}

function mountForm(extra: Record<string, unknown> = {}) {
  return mount(BillingCorrectionForm, {
    props: { initial, submitLabel: 'Enviar corrección', ...extra },
  })
}

type Form = ReturnType<typeof mountForm>

const alertOf = (wrapper: Form) => wrapper.find('.billing-correction-form__alert')

const radiosOf = (wrapper: Form, test: string) =>
  wrapper.findAll<HTMLInputElement>(`[data-test="${test}"] input[type="radio"]`)

const labelsOf = (wrapper: Form, test: string) =>
  wrapper.findAll(`[data-test="${test}"] .n-radio-button`).map((button) => button.text())

const checkedOf = (wrapper: Form, test: string) =>
  radiosOf(wrapper, test).find((radio) => radio.element.checked)?.element.value ?? null

async function choose(wrapper: Form, test: string, value: string) {
  await wrapper.get(`[data-test="${test}"] input[value="${value}"]`).setValue(true)
}

const numberOf = (wrapper: Form) =>
  wrapper.get('[data-test="billing-id-number"] input').element as HTMLInputElement

async function send(wrapper: Form) {
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

describe('BillingCorrectionForm', () => {
  it('starts from the invoiced data and asks no consent', () => {
    const wrapper = mountForm()
    const value = (selector: string) => (wrapper.find(selector).element as HTMLInputElement).value

    expect(value('[data-test="billing-id-number"] input')).toBe('1790012345001')
    expect(value('[data-test="billing-legal-name"] input')).toBe('Bicicletas SA')
    expect(value('[data-test="billing-email"] input')).toBe('facturas@bicis.com')
    expect(value('[data-test="billing-address"] input')).toBe('Av. Amazonas')
    expect(wrapper.find('[data-test="billing-consent"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="billing-submit"]').text()).toContain('Enviar corrección')
  })

  it('hands the correction over instead of creating an account', async () => {
    const wrapper = mountForm()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(createAccount).not.toHaveBeenCalled()
    expect(wrapper.emitted('submit')).toEqual([[initial]])
  })

  it('shows a rejected identification under the number and the rest in the alert', async () => {
    const wrapper = mountForm({
      serverError: {
        message: 'RUC no registrado',
        messageKey: 'billing.identification_invalid',
        fields: null,
      },
    })
    expect(wrapper.text()).toContain('RUC no registrado')
    expect(alertOf(wrapper).exists()).toBe(false)

    await wrapper.setProps({
      serverError: { message: 'Ya no se puede corregir', messageKey: null, fields: null },
    })
    expect(alertOf(wrapper).text()).toContain('Ya no se puede corregir')
  })

  it('asks where the document is from, then its kind', async () => {
    const wrapper = mountForm()

    expect(wrapper.text()).toContain('¿De dónde es el documento?')
    expect(labelsOf(wrapper, 'billing-id-origin')).toEqual(['Ecuador', 'Otro país'])
    expect(checkedOf(wrapper, 'billing-id-origin')).toBe('ecuador')
    expect(labelsOf(wrapper, 'billing-id-type')).toEqual(['Cédula', 'RUC'])
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('ruc')
    expect(numberOf(wrapper).placeholder).toBe('13 dígitos')
    expect(numberOf(wrapper).inputMode).toBe('numeric')

    await choose(wrapper, 'billing-id-origin', 'foreign')

    expect(labelsOf(wrapper, 'billing-id-type')).toEqual(['Pasaporte', 'Documento de otro país'])
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('foreign_id')
    expect(numberOf(wrapper).value).toBe('1790012345001')
    expect(numberOf(wrapper).placeholder).toBe('Como aparece en el documento')
    expect(numberOf(wrapper).inputMode).toBe('text')
    expect(wrapper.text()).toContain('Cédula, DNI, RUT u otro documento de identidad de su país.')

    await choose(wrapper, 'billing-id-type', 'passport')

    expect(numberOf(wrapper).placeholder).toBe('Letras y números')
    expect(wrapper.text()).not.toContain('Cédula, DNI, RUT')
  })

  it('opens an invoiced document of another country on its origin', () => {
    const wrapper = mountForm({
      initial: { ...initial, idType: 'foreign_id', idNumber: '12.345.678-K' },
    })

    expect(checkedOf(wrapper, 'billing-id-origin')).toBe('foreign')
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('foreign_id')
  })

  it.each([
    ['national_id', '171003406', 'La cédula tiene 10 dígitos.'],
    ['ruc', '1710034065', 'El RUC tiene 13 dígitos.'],
    ['passport', 'A'.repeat(21), 'El pasaporte lleva hasta 20 letras o números.'],
    [
      'foreign_id',
      '1'.repeat(21),
      'Escribe hasta 20 letras o números; puede llevar puntos y guiones.',
    ],
    ['foreign_id', 'MUÑOZ/1', 'Escribe hasta 20 letras o números; puede llevar puntos y guiones.'],
  ])('refuses the %s "%s" in the words of its kind', async (kind, number, message) => {
    const wrapper = mountForm()
    if (kind === 'passport' || kind === 'foreign_id') {
      await choose(wrapper, 'billing-id-origin', 'foreign')
    }
    await choose(wrapper, 'billing-id-type', kind)
    await wrapper.get('[data-test="billing-id-number"] input').setValue(number)

    await send(wrapper)

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.text()).toContain(message)
  })

  it('hands over a document of another country in capitals, with its dots and hyphens', async () => {
    const wrapper = mountForm()
    await choose(wrapper, 'billing-id-origin', 'foreign')
    await wrapper.get('[data-test="billing-id-number"] input').setValue(' 12.345.678-k ')

    await send(wrapper)

    expect(wrapper.emitted('submit')).toEqual([
      [{ ...initial, idType: 'foreign_id', idNumber: '12.345.678-K' }],
    ])
  })

  it('stops showing a rejected identification once its origin changes', async () => {
    const wrapper = mountForm({
      serverError: {
        message: 'RUC no registrado',
        messageKey: 'billing.identification_invalid',
        fields: null,
      },
    })

    await choose(wrapper, 'billing-id-origin', 'foreign')

    expect(wrapper.text()).not.toContain('RUC no registrado')
    expect(alertOf(wrapper).exists()).toBe(false)
    expect(wrapper.find('[data-test="billing-foreign-way-out"]').exists()).toBe(false)
  })

  it('cancels', async () => {
    const wrapper = mountForm()

    const buttons = wrapper.findAll('button')
    await buttons[buttons.length - 1]!.trigger('click')

    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })
})

import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import BillingAccountForm from './BillingAccountForm.vue'

const calls: string[] = []
const recordConsents = vi.fn(async () => {
  calls.push('consent')
})
const createAccount = vi.fn(async (_request: unknown) => {
  calls.push('create')
  return { id: 'ba-new' }
})

vi.mock('@/features/account/composables/mutations/use-record-invoice-consent', () => ({
  useRecordInvoiceConsent: () => ({ mutateAsync: recordConsents, isPending: ref(false) }),
}))

vi.mock('@/features/account/composables/mutations/use-create-billing-account', () => ({
  useCreateBillingAccount: () => ({ mutateAsync: createAccount, isPending: ref(false) }),
}))

const profileCountryIso = ref<string | null>(null)
const readProfileCountry = vi.fn(() => profileCountryIso)

vi.mock('@/features/account/composables/use-profile-country-iso', () => ({
  useProfileCountryIso: () => readProfileCountry(),
}))

const mounted: VueWrapper[] = []

afterEach(() => {
  calls.length = 0
  profileCountryIso.value = null
  readProfileCountry.mockClear()
  recordConsents.mockClear()
  createAccount.mockClear()
  while (mounted.length) mounted.pop()!.unmount()
})

function mountForm(needsConsent: boolean, extra: Record<string, unknown> = {}) {
  const wrapper = mount(BillingAccountForm, {
    attachTo: document.body,
    props: {
      needsConsent,
      prefill: { legalName: 'Juan Pérez', email: 'juan@correo.com' },
      ...extra,
    },
  })
  mounted.push(wrapper)
  return wrapper
}

type Form = ReturnType<typeof mountForm>

const input = (wrapper: Form, test: string) =>
  wrapper.get(`[data-test="${test}"]`).element as HTMLInputElement

async function fillIdNumber(wrapper: Form, value: string) {
  await wrapper.get('[data-test="billing-id-number"]').setValue(value)
}

async function submit(wrapper: Form) {
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

const errorOf = (wrapper: Form, test: string) => {
  const field = input(wrapper, test)
  const id = field
    .getAttribute('aria-describedby')
    ?.split(' ')
    .find((part) => part.endsWith('-error'))
  return id ? (document.getElementById(id)?.textContent?.trim() ?? null) : null
}

const radiosOf = (wrapper: Form, test: string) =>
  wrapper.findAll<HTMLInputElement>(`[data-test="${test}"] input[type="radio"]`)

const labelsOf = (wrapper: Form, test: string) =>
  radiosOf(wrapper, test).map((radio) => radio.element.parentElement?.textContent?.trim())

const checkedOf = (wrapper: Form, test: string) =>
  radiosOf(wrapper, test).find((radio) => radio.element.checked)?.element.value ?? null

async function choose(wrapper: Form, test: string, value: string) {
  await wrapper.get(`[data-test="${test}"] input[value="${value}"]`).setValue(true)
}

const wayOut = (wrapper: Form) => wrapper.find('[data-test="billing-foreign-way-out"]')

const rejectedIdentification = (message: string) => ({
  isAxiosError: true,
  response: { data: { error: { message, messageKey: 'billing.identification_invalid' } } },
})

describe('BillingAccountForm', () => {
  it('prefills the name and the email from the profile', () => {
    const wrapper = mountForm(true)

    expect(input(wrapper, 'billing-legal-name').value).toBe('Juan Pérez')
    expect(input(wrapper, 'billing-email').value).toBe('juan@correo.com')
  })

  it('validates on its own: no browser bubble, the email still opens the email keyboard', () => {
    const wrapper = mountForm(false)

    expect(wrapper.get('form').attributes('novalidate')).toBeDefined()
    expect(input(wrapper, 'billing-email').type).toBe('email')
  })

  it('labels every field', () => {
    const wrapper = mountForm(true)

    for (const test of [
      'billing-id-number',
      'billing-legal-name',
      'billing-email',
      'billing-address',
    ]) {
      const field = input(wrapper, test)
      expect(wrapper.find(`label[for="${field.id}"]`).exists()).toBe(true)
    }
  })

  it('asks where the document is from, then its kind, among native radios', () => {
    const wrapper = mountForm(false)
    const origin = wrapper.get('[data-test="billing-id-origin"]')
    const kind = wrapper.get('[data-test="billing-id-type"]')

    expect(origin.element.tagName).toBe('FIELDSET')
    expect(origin.get('legend').text()).toBe('¿De dónde es tu documento?')
    expect(labelsOf(wrapper, 'billing-id-origin')).toEqual(['Ecuador', 'Otro país'])
    expect(kind.element.tagName).toBe('FIELDSET')
    expect(kind.get('legend').text()).toBe('Tipo de identificación')
    expect(labelsOf(wrapper, 'billing-id-type')).toEqual(['Cédula', 'RUC'])
  })

  it('opens on Ecuador with the cédula already chosen for a buyer of Ecuador', () => {
    profileCountryIso.value = 'EC'
    const wrapper = mountForm(false)

    expect(checkedOf(wrapper, 'billing-id-origin')).toBe('ecuador')
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('national_id')
    expect(input(wrapper, 'billing-id-number').placeholder).toBe('10 dígitos')
    expect(input(wrapper, 'billing-id-number').inputMode).toBe('numeric')
  })

  it('opens the same way while the country of the buyer is not known', () => {
    const wrapper = mountForm(false)

    expect(checkedOf(wrapper, 'billing-id-origin')).toBe('ecuador')
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('national_id')
  })

  it('opens on another country with the document of their country for a foreign buyer', () => {
    profileCountryIso.value = 'CO'
    const wrapper = mountForm(false)
    const number = input(wrapper, 'billing-id-number')

    expect(checkedOf(wrapper, 'billing-id-origin')).toBe('foreign')
    expect(labelsOf(wrapper, 'billing-id-type')).toEqual(['Pasaporte', 'Documento de mi país'])
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('foreign_id')
    expect(number.placeholder).toBe('Como aparece en tu documento')
    expect(number.inputMode).toBe('text')
    expect(document.getElementById(number.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Cédula, DNI, RUT u otro documento de identidad de tu país.',
    )
  })

  it('takes the country of a profile that arrives after the form, while nothing was touched', async () => {
    const wrapper = mountForm(false)

    profileCountryIso.value = 'ES'
    await flushPromises()

    expect(checkedOf(wrapper, 'billing-id-origin')).toBe('foreign')
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('foreign_id')
  })

  it('drops the cédula message when a profile that arrives after changes the kind', async () => {
    const wrapper = mountForm(false)
    await submit(wrapper)
    expect(errorOf(wrapper, 'billing-id-number')).toBe('La cédula tiene 10 dígitos.')
    expect(wayOut(wrapper).exists()).toBe(true)

    profileCountryIso.value = 'CO'
    await flushPromises()

    expect(checkedOf(wrapper, 'billing-id-origin')).toBe('foreign')
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('foreign_id')
    expect(errorOf(wrapper, 'billing-id-number')).toBeNull()
    expect(input(wrapper, 'billing-id-number').getAttribute('aria-invalid')).not.toBe('true')
    expect(wayOut(wrapper).exists()).toBe(false)
  })

  it('keeps the cédula message when the profile that arrives after is of Ecuador', async () => {
    const wrapper = mountForm(false)
    await submit(wrapper)

    profileCountryIso.value = 'EC'
    await flushPromises()

    expect(checkedOf(wrapper, 'billing-id-type')).toBe('national_id')
    expect(errorOf(wrapper, 'billing-id-number')).toBe('La cédula tiene 10 dígitos.')
  })

  it('keeps what the person chose or typed when the profile arrives after', async () => {
    const chose = mountForm(false)
    await choose(chose, 'billing-id-type', 'ruc')
    const typed = mountForm(false)
    await fillIdNumber(typed, '17')

    profileCountryIso.value = 'ES'
    await flushPromises()

    expect(checkedOf(chose, 'billing-id-type')).toBe('ruc')
    expect(checkedOf(typed, 'billing-id-type')).toBe('national_id')
    expect(input(typed, 'billing-id-number').value).toBe('17')
  })

  it('follows the kind with the placeholder, the keyboard and the hint', async () => {
    const wrapper = mountForm(false)
    const number = () => input(wrapper, 'billing-id-number')

    await choose(wrapper, 'billing-id-type', 'ruc')
    expect(number().placeholder).toBe('13 dígitos')
    expect(number().inputMode).toBe('numeric')

    await choose(wrapper, 'billing-id-origin', 'foreign')
    await choose(wrapper, 'billing-id-type', 'passport')
    expect(number().placeholder).toBe('Letras y números')
    expect(number().inputMode).toBe('text')
    expect(wrapper.find('.form-field__hint').exists()).toBe(false)

    await choose(wrapper, 'billing-id-type', 'foreign_id')
    expect(wrapper.get('.form-field__hint').text()).toBe(
      'Cédula, DNI, RUT u otro documento de identidad de tu país.',
    )
  })

  it('starts each origin on its own kind and keeps the number written', async () => {
    const wrapper = mountForm(false)
    await fillIdNumber(wrapper, '12345678')

    await choose(wrapper, 'billing-id-origin', 'foreign')
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('foreign_id')
    expect(input(wrapper, 'billing-id-number').value).toBe('12345678')

    await choose(wrapper, 'billing-id-origin', 'ecuador')
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('national_id')
    expect(input(wrapper, 'billing-id-number').value).toBe('12345678')
  })

  it('drops the error of the number when the origin changes', async () => {
    const wrapper = mountForm(false)
    await fillIdNumber(wrapper, '12345')
    await submit(wrapper)
    expect(errorOf(wrapper, 'billing-id-number')).toBe('La cédula tiene 10 dígitos.')

    await choose(wrapper, 'billing-id-origin', 'foreign')

    expect(errorOf(wrapper, 'billing-id-number')).toBeNull()
    expect(input(wrapper, 'billing-id-number').getAttribute('aria-invalid')).toBeNull()
  })

  it.each([
    ['national_id', '171003406', 'La cédula tiene 10 dígitos.'],
    ['national_id', '17100340651', 'La cédula tiene 10 dígitos.'],
    ['ruc', '179001234500', 'El RUC tiene 13 dígitos.'],
    ['ruc', '17900123450011', 'El RUC tiene 13 dígitos.'],
    ['passport', 'A'.repeat(21), 'El pasaporte lleva hasta 20 letras o números.'],
    ['passport', 'AB.123', 'El pasaporte lleva hasta 20 letras o números.'],
    [
      'foreign_id',
      '1'.repeat(21),
      'Escribe hasta 20 letras o números; puede llevar puntos y guiones.',
    ],
    ['foreign_id', 'MUÑOZ123', 'Escribe hasta 20 letras o números; puede llevar puntos y guiones.'],
    ['foreign_id', '12/345', 'Escribe hasta 20 letras o números; puede llevar puntos y guiones.'],
    ['foreign_id', '', 'Escribe hasta 20 letras o números; puede llevar puntos y guiones.'],
    ['foreign_id', '-', 'Escribe hasta 20 letras o números; puede llevar puntos y guiones.'],
    ['foreign_id', '...', 'Escribe hasta 20 letras o números; puede llevar puntos y guiones.'],
    ['foreign_id', '.-.', 'Escribe hasta 20 letras o números; puede llevar puntos y guiones.'],
  ])('refuses the %s "%s" in the words of its kind', async (kind, number, message) => {
    const wrapper = mountForm(false)
    if (kind === 'passport' || kind === 'foreign_id') {
      await choose(wrapper, 'billing-id-origin', 'foreign')
    }
    await choose(wrapper, 'billing-id-type', kind)
    await fillIdNumber(wrapper, number)

    await submit(wrapper)

    expect(createAccount).not.toHaveBeenCalled()
    expect(errorOf(wrapper, 'billing-id-number')).toBe(message)
  })

  it.each([
    ['national_id', ' 1710034065 ', '1710034065'],
    ['ruc', '1790012345001', '1790012345001'],
    ['passport', 'ab-123 45', 'AB12345'],
    ['passport', 'a'.repeat(20), 'A'.repeat(20)],
    ['foreign_id', '12.345.678-k', '12.345.678-K'],
    ['foreign_id', ' 12 345 678 z ', '12345678Z'],
    ['foreign_id', '1'.repeat(20), '1'.repeat(20)],
    ['foreign_id', 'a-1', 'A-1'],
  ])('saves the %s "%s" as %s', async (kind, number, sent) => {
    const wrapper = mountForm(false)
    if (kind === 'passport' || kind === 'foreign_id') {
      await choose(wrapper, 'billing-id-origin', 'foreign')
    }
    await choose(wrapper, 'billing-id-type', kind)
    await fillIdNumber(wrapper, number)

    await submit(wrapper)

    expect(createAccount).toHaveBeenCalledWith(
      expect.objectContaining({ idType: kind, idNumber: sent }),
    )
  })

  describe('a cédula that fails', () => {
    it('offers the document of another country when its format is wrong', async () => {
      const wrapper = mountForm(false)
      expect(wayOut(wrapper).exists()).toBe(false)
      await fillIdNumber(wrapper, 'AB123456')

      await submit(wrapper)

      expect(wayOut(wrapper).get('p').text()).toBe(
        '¿Tu documento es de otro país? Úsalo tal como aparece, sin cambiarlo.',
      )
      expect(wayOut(wrapper).get('button').text()).toBe('Usar documento de otro país')
      expect(wayOut(wrapper).get('button').attributes('type')).toBe('button')
      // Read aloud when it comes in, without cutting the error of the number short.
      expect(wayOut(wrapper).attributes('role')).toBe('status')
    })

    it('offers it when the server refuses the cédula', async () => {
      createAccount.mockRejectedValueOnce(rejectedIdentification('La cédula no es válida'))
      const wrapper = mountForm(false)
      await fillIdNumber(wrapper, '1710034060')

      await submit(wrapper)

      expect(errorOf(wrapper, 'billing-id-number')).toBe('La cédula no es válida')
      expect(wayOut(wrapper).exists()).toBe(true)
    })

    it('offers it when whoever sent the correction says the server refused the cédula', async () => {
      const wrapper = mountForm(false, {
        mode: 'correct',
        initial: {
          idType: 'national_id',
          idNumber: '1710034060',
          legalName: 'Juan Pérez',
          email: 'juan@correo.com',
        },
      })
      expect(wayOut(wrapper).exists()).toBe(false)

      await wrapper.setProps({
        serverError: {
          message: 'La cédula no es válida',
          messageKey: 'billing.identification_invalid',
          fields: null,
        },
      })

      expect(wayOut(wrapper).exists()).toBe(true)
      await wayOut(wrapper).get('button').trigger('click')
      expect(errorOf(wrapper, 'billing-id-number')).toBeNull()
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
      expect(wrapper.emitted('submit')).toBeUndefined()
    })

    it('moves to the document of another country with the same number, without sending', async () => {
      const wrapper = mountForm(false)
      await fillIdNumber(wrapper, '12.345.678-k')
      await submit(wrapper)

      await wayOut(wrapper).get('button').trigger('click')
      await flushPromises()

      expect(checkedOf(wrapper, 'billing-id-origin')).toBe('foreign')
      expect(checkedOf(wrapper, 'billing-id-type')).toBe('foreign_id')
      expect(input(wrapper, 'billing-id-number').value).toBe('12.345.678-k')
      expect(errorOf(wrapper, 'billing-id-number')).toBeNull()
      expect(wayOut(wrapper).exists()).toBe(false)
      expect(document.activeElement).toBe(input(wrapper, 'billing-id-number'))
      expect(createAccount).not.toHaveBeenCalled()

      await submit(wrapper)

      expect(createAccount).toHaveBeenCalledWith(
        expect.objectContaining({ idType: 'foreign_id', idNumber: '12.345.678-K' }),
      )
    })

    it('offers nothing for a RUC nor for a document of another country', async () => {
      createAccount.mockRejectedValueOnce(rejectedIdentification('RUC no registrado'))
      const wrapper = mountForm(false)
      await choose(wrapper, 'billing-id-type', 'ruc')
      await fillIdNumber(wrapper, '123')
      await submit(wrapper)
      expect(errorOf(wrapper, 'billing-id-number')).toBe('El RUC tiene 13 dígitos.')
      expect(wayOut(wrapper).exists()).toBe(false)

      await fillIdNumber(wrapper, '1790012345001')
      await submit(wrapper)
      expect(errorOf(wrapper, 'billing-id-number')).toBe('RUC no registrado')
      expect(wayOut(wrapper).exists()).toBe(false)

      await choose(wrapper, 'billing-id-origin', 'foreign')
      await fillIdNumber(wrapper, '12/3')
      await submit(wrapper)
      expect(errorOf(wrapper, 'billing-id-number')).toContain('Escribe hasta 20')
      expect(wayOut(wrapper).exists()).toBe(false)

      await choose(wrapper, 'billing-id-type', 'passport')
      await fillIdNumber(wrapper, 'AB/3')
      await submit(wrapper)
      expect(errorOf(wrapper, 'billing-id-number')).toContain('El pasaporte')
      expect(wayOut(wrapper).exists()).toBe(false)
    })
  })

  it('says nothing before the person leaves a field or sends', () => {
    const wrapper = mountForm(true)

    expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(0)
    expect(wrapper.find('.form-field__error').exists()).toBe(false)
  })

  it('shows a wrong email under its field and keeps it from the server', async () => {
    const wrapper = mountForm(false)
    await fillIdNumber(wrapper, '1710034065')
    await wrapper.get('[data-test="billing-email"]').setValue('juan@')

    await submit(wrapper)

    expect(createAccount).not.toHaveBeenCalled()
    expect(input(wrapper, 'billing-email').getAttribute('aria-invalid')).toBe('true')
    expect(errorOf(wrapper, 'billing-email')).toBe('Escribe un correo válido')
  })

  // Like the other client forms: an error that appeared on leaving a field would push the button
  // away from under the pointer that is about to press it.
  it('waits for the send to say what is wrong, not for the person to leave a field', async () => {
    const wrapper = mountForm(false)
    const email = wrapper.get('[data-test="billing-email"]')

    await email.setValue('juan@')
    await email.trigger('blur')
    await flushPromises()

    expect(errorOf(wrapper, 'billing-email')).toBeNull()
  })

  // The sheet sits on the bottom edge: an error that went away on leaving the field would shrink
  // it, and everything above would drop under the finger that is tapping "RUC".
  it('keeps the error of a send until the field changes, not until the person leaves it', async () => {
    const wrapper = mountForm(false)
    await fillIdNumber(wrapper, '12345')
    await submit(wrapper)
    expect(errorOf(wrapper, 'billing-id-number')).not.toBeNull()

    await wrapper.get('[data-test="billing-id-number"]').trigger('blur')
    await flushPromises()
    expect(errorOf(wrapper, 'billing-id-number')).not.toBeNull()
  })

  // The message names the kind the number was checked as: it leaves when the kind changes.
  it('drops the error of the number when its kind changes', async () => {
    const wrapper = mountForm(false)
    await fillIdNumber(wrapper, '12345')
    await submit(wrapper)

    await choose(wrapper, 'billing-id-type', 'ruc')

    expect(input(wrapper, 'billing-id-number').placeholder).toBe('13 dígitos')
    expect(errorOf(wrapper, 'billing-id-number')).toBeNull()
  })

  it('keeps a malformed number from the server and takes the focus to it', async () => {
    const wrapper = mountForm(false)
    await fillIdNumber(wrapper, '171003406')

    await submit(wrapper)

    expect(createAccount).not.toHaveBeenCalled()
    expect(errorOf(wrapper, 'billing-id-number')).toBe('La cédula tiene 10 dígitos.')
    expect(document.activeElement).toBe(input(wrapper, 'billing-id-number'))
  })

  it('does not save while the consent box is unchecked, and says why next to it', async () => {
    const wrapper = mountForm(true)
    await fillIdNumber(wrapper, '1710034065')

    await submit(wrapper)

    expect(recordConsents).not.toHaveBeenCalled()
    expect(createAccount).not.toHaveBeenCalled()
    expect(errorOf(wrapper, 'billing-consent')).toBe(
      'Acepta recibir tu factura electrónica para continuar',
    )
    expect(document.activeElement).toBe(input(wrapper, 'billing-consent'))
  })

  it('records the consent before saving the account and reports the new id', async () => {
    const wrapper = mountForm(true)
    await fillIdNumber(wrapper, '1710034065')
    await wrapper.get('[data-test="billing-consent"]').setValue(true)

    await submit(wrapper)

    expect(calls).toEqual(['consent', 'create'])
    expect(createAccount).toHaveBeenCalledWith({
      idType: 'national_id',
      idNumber: '1710034065',
      legalName: 'Juan Pérez',
      email: 'juan@correo.com',
    })
    expect(wrapper.emitted('saved')).toEqual([['ba-new']])
  })

  it('opens and closes what the consent means', async () => {
    const wrapper = mountForm(true)
    const more = wrapper.get('[data-test="billing-consent-more"]')

    expect(more.attributes('aria-expanded')).toBe('false')
    await more.trigger('click')
    expect(more.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get(`#${more.attributes('aria-controls')}`).text()).toContain('SRI')
    await more.trigger('click')
    expect(wrapper.find(`#${more.attributes('aria-controls')}`).exists()).toBe(false)
  })

  it('does not show the consent box to a user who already consented', async () => {
    const wrapper = mountForm(false)
    await fillIdNumber(wrapper, '1710034065')

    expect(wrapper.find('[data-test="billing-consent"]').exists()).toBe(false)
    await submit(wrapper)
    expect(recordConsents).not.toHaveBeenCalled()
    expect(createAccount).toHaveBeenCalled()
  })

  it('keeps the consent box on screen when the account is rejected after the consent was recorded', async () => {
    createAccount.mockRejectedValueOnce(new Error('rejected'))
    const wrapper = mountForm(true)
    await fillIdNumber(wrapper, '1710034065')
    await wrapper.get('[data-test="billing-consent"]').setValue(true)

    await submit(wrapper)
    await wrapper.setProps({ needsConsent: false })

    expect(wrapper.find('[data-test="billing-consent"]').exists()).toBe(true)
    expect(wrapper.emitted('saved')).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toContain(
      'No pudimos guardar tus datos de facturación. Intenta de nuevo.',
    )
  })

  it('speaks plainly: no shouting, no formal requests', () => {
    const wrapper = mountForm(true)

    expect(wrapper.text()).not.toMatch(/[¡!]|ingrese|por favor/i)
  })

  it('cancels', async () => {
    const wrapper = mountForm(false)

    await wrapper.get('[data-test="billing-cancel"]').trigger('click')

    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  describe('correct mode', () => {
    const initial = {
      idType: 'ruc' as const,
      idNumber: '1790012345001',
      legalName: 'Bicicletas SA',
      email: 'facturas@bicis.com',
      address: 'Av. Amazonas',
    }

    function mountCorrect(extra: Record<string, unknown> = {}) {
      return mountForm(true, {
        prefill: { legalName: 'Otro', email: 'otro@correo.com' },
        mode: 'correct',
        initial,
        submitLabel: 'Enviar corrección',
        ...extra,
      })
    }

    it('prefills every field and hides consent in correct mode', () => {
      const wrapper = mountCorrect()

      expect(input(wrapper, 'billing-id-number').value).toBe('1790012345001')
      expect(input(wrapper, 'billing-legal-name').value).toBe('Bicicletas SA')
      expect(input(wrapper, 'billing-email').value).toBe('facturas@bicis.com')
      expect(input(wrapper, 'billing-address').value).toBe('Av. Amazonas')
      expect(checkedOf(wrapper, 'billing-id-origin')).toBe('ecuador')
      expect(checkedOf(wrapper, 'billing-id-type')).toBe('ruc')
      expect(wrapper.find('[data-test="billing-consent"]').exists()).toBe(false)
      expect(wrapper.get('[data-test="billing-submit"]').text()).toContain('Enviar corrección')
    })

    it('emits submit instead of creating an account in correct mode', async () => {
      const wrapper = mountCorrect()

      await submit(wrapper)

      expect(createAccount).not.toHaveBeenCalled()
      expect(recordConsents).not.toHaveBeenCalled()
      expect(wrapper.emitted('submit')).toEqual([[initial]])
    })

    it('shows an identification error of the server under the number', () => {
      const wrapper = mountCorrect({
        serverError: {
          message: 'RUC no registrado',
          messageKey: 'billing.identification_invalid',
          fields: null,
        },
      })

      expect(errorOf(wrapper, 'billing-id-number')).toBe('RUC no registrado')
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    })

    it('shows the identification field of a validation answer under the number', () => {
      const wrapper = mountCorrect({
        serverError: {
          message: 'Datos inválidos',
          messageKey: 'errors.VALIDATION_FAILED',
          fields: { idNumber: ['El número es obligatorio'] },
        },
      })

      expect(errorOf(wrapper, 'billing-id-number')).toBe('El número es obligatorio')
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    })

    it('sends every other server error to the alert', async () => {
      const wrapper = mountCorrect({
        serverError: {
          message: 'La razón social no es válida',
          messageKey: 'billing.legal_name_invalid',
          fields: null,
        },
      })
      expect(wrapper.get('[role="alert"]').text()).toContain('La razón social no es válida')

      await wrapper.setProps({
        serverError: { message: 'Ya no se puede corregir', messageKey: null, fields: null },
      })
      expect(wrapper.get('[role="alert"]').text()).toContain('Ya no se puede corregir')
    })
  })

  it('edits saved data: says when it applies, asks no consent and hands the request over', async () => {
    const wrapper = mountForm(true, {
      mode: 'edit',
      prefill: { legalName: '', email: '' },
      initial: {
        idType: 'national_id',
        idNumber: '1710034065',
        legalName: 'Juan Pérez',
        email: 'juan@correo.com',
      },
      submitLabel: 'Guardar cambios',
    })

    expect(wrapper.get('[data-test="billing-edit-note"]').text()).toBe(
      'Los cambios aplican a tus próximas compras.',
    )
    expect(wrapper.text()).not.toContain('Acepto recibir')
    await submit(wrapper)

    expect(createAccount).not.toHaveBeenCalled()
    expect(wrapper.emitted('submit')?.[0]?.[0]).toEqual({
      idType: 'national_id',
      idNumber: '1710034065',
      legalName: 'Juan Pérez',
      email: 'juan@correo.com',
    })
  })

  it('opens a saved document of another country on its origin, whatever the profile says', async () => {
    profileCountryIso.value = 'EC'
    const initial = {
      idType: 'foreign_id' as const,
      idNumber: '12.345.678-K',
      legalName: 'Camila Rojas',
      email: 'camila@correo.com',
    }
    const wrapper = mountForm(true, {
      mode: 'edit',
      prefill: { legalName: '', email: '' },
      initial,
      submitLabel: 'Guardar cambios',
    })

    expect(readProfileCountry).not.toHaveBeenCalled()
    expect(checkedOf(wrapper, 'billing-id-origin')).toBe('foreign')
    expect(labelsOf(wrapper, 'billing-id-type')).toEqual(['Pasaporte', 'Documento de mi país'])
    expect(checkedOf(wrapper, 'billing-id-type')).toBe('foreign_id')
    expect(input(wrapper, 'billing-id-number').value).toBe('12.345.678-K')

    await submit(wrapper)

    expect(wrapper.emitted('submit')).toEqual([[initial]])
  })

  it('opens a saved passport on another country and a saved cédula on Ecuador', () => {
    const saved = { idNumber: 'AB12345', legalName: 'Ana', email: 'ana@correo.com' }
    profileCountryIso.value = 'CO'

    const passport = mountForm(false, { mode: 'edit', initial: { ...saved, idType: 'passport' } })
    const cedula = mountForm(false, {
      mode: 'edit',
      initial: { ...saved, idType: 'national_id', idNumber: '1710034065' },
    })

    expect(checkedOf(passport, 'billing-id-origin')).toBe('foreign')
    expect(checkedOf(passport, 'billing-id-type')).toBe('passport')
    expect(checkedOf(cedula, 'billing-id-origin')).toBe('ecuador')
    expect(checkedOf(cedula, 'billing-id-type')).toBe('national_id')
  })
})

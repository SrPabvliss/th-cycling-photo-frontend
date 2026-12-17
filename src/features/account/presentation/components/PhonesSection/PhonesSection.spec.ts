import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { AxiosError, type AxiosResponse } from 'axios'
import { computed, defineComponent, h, ref } from 'vue'

import type { IUserPhone } from '../../../types/responses/user-phone.response'
import PhonesSection from './PhonesSection.vue'

const phones = ref<IUserPhone[]>([])
const remove = vi.fn()
const add = vi.fn()
const update = vi.fn()
const success = vi.fn()
const phonesAskedWith = vi.fn()

vi.mock('../../../composables/queries/use-my-phones', () => ({
  useMyPhonesQuery: (options: unknown) => (
    phonesAskedWith(options),
    {
      data: computed(() => phones.value),
      status: computed(() => 'success'),
      isFetching: ref(false),
      refetch: vi.fn(),
    }
  ),
}))
const profileCountryId = ref<number | null>(null)
vi.mock('../../../composables/queries/use-my-profile', () => ({
  useMyProfileQuery: () => ({
    data: computed(() => ({ countryId: profileCountryId.value })),
  }),
}))
vi.mock('@/features/locations/composables/queries/use-countries', () => ({
  useCountriesQuery: () => ({
    data: ref([
      { id: 63, name: 'Ecuador', isoCode: 'EC' },
      { id: 47, name: 'Colombia', isoCode: 'CO' },
    ]),
  }),
}))
vi.mock('../../../composables/mutations/use-add-phone', () => ({
  useAddPhone: () => ({ mutateAsync: add, isPending: ref(false) }),
}))
vi.mock('../../../composables/mutations/use-update-phone', () => ({
  useUpdatePhone: () => ({ mutateAsync: update, isPending: ref(false) }),
}))
vi.mock('../../../composables/mutations/use-delete-phone', () => ({
  useDeletePhone: () => ({ mutateAsync: remove, isPending: ref(false) }),
}))
vi.mock('../../../composables/mutations/use-set-primary-phone', () => ({
  useSetPrimaryPhone: () => ({ mutateAsync: vi.fn(), isPending: ref(false) }),
}))
vi.mock('naive-ui', async (original) => ({
  ...(await original<typeof import('naive-ui')>()),
  useMessage: () => ({ success }),
}))
vi.mock('intl-tel-input/styles', () => ({}))
// The real phone input is checked in phone-input.spec.ts; this one keeps its contract: it starts
// on the country it is given, sends the full number with "+" and says whether it is valid (nine
// digits after the code for Ecuador, ten for Colombia), only when that changes.
const DIAL_CODES: Record<string, { dialCode: string; digits: number }> = {
  ec: { dialCode: '593', digits: 9 },
  co: { dialCode: '57', digits: 10 },
}
const phoneInputOptions = vi.fn()
vi.mock('intl-tel-input/vueWithUtils', () => ({
  default: defineComponent({
    props: {
      inputProps: { type: Object, default: () => ({}) },
      options: { type: Object, default: () => ({}) },
      usePreciseValidation: Boolean,
      value: { type: String, default: '' },
    },
    emits: ['changeNumber', 'changeValidity'],
    setup(props, { emit, expose }) {
      phoneInputOptions({ ...props.options, usePreciseValidation: props.usePreciseValidation })
      const saved = Object.values(DIAL_CODES).find((each) =>
        props.value.startsWith(`+${each.dialCode}`),
      )
      const country = saved ?? DIAL_CODES[props.options.initialCountry as string]!
      let typed = props.value.replace(`+${country.dialCode}`, '')
      const isValid = () => typed.length === country.digits
      // A saved number is judged when it mounts, without announcing it.
      let announced = props.value ? isValid() : undefined
      expose({
        instance: {
          getSelectedCountryData: () => ({ dialCode: country.dialCode }),
          isValidNumberPrecise: isValid,
        },
      })
      return () =>
        h('input', {
          ...props.inputProps,
          type: 'tel',
          onInput: (event: Event) => {
            typed = (event.target as HTMLInputElement).value.replace(/\D/g, '')
            emit('changeNumber', typed ? `+${country.dialCode}${typed}` : '')
            if (isValid() !== announced) emit('changeValidity', (announced = isValid()))
          },
        })
    },
  }),
}))

const phone = (id: string, isPrimary: boolean, isWhatsapp = true): IUserPhone => ({
  id,
  phoneNumber: `+59399${id.padStart(7, '0')}`,
  label: id === 'p1' ? 'Personal' : null,
  isWhatsapp,
  isPrimary,
})

const mounted: { unmount(): void }[] = []
async function mountSection() {
  mounted.push(mount(PhonesSection, { attachTo: document.body }))
  await flushPromises()
  return new DOMWrapper(document.body)
}
const buttonNamed = (wrapper: DOMWrapper<Element>, name: string) =>
  wrapper.findAll('button').find((each) => each.text().replace(/\s+/g, ' ').trim() === name)

describe('PhonesSection', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    phones.value = [phone('p1', true), phone('p2', false, false)]
    profileCountryId.value = null
    phoneInputOptions.mockClear()
    remove.mockReset()
    add.mockReset()
    update.mockReset()
    success.mockReset()
  })
  afterEach(() => {
    while (mounted.length) mounted.pop()!.unmount()
  })

  it('reads the numbers without a toast: a failure has its own message here', async () => {
    await mountSection()

    expect(phonesAskedWith).toHaveBeenCalledWith({ silent: true })
  })

  it('lists each number with its label, the main one and WhatsApp', async () => {
    const wrapper = await mountSection()

    const rows = wrapper.findAll('.phones-section__row')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('Principal')
    expect(rows[0]!.text()).toContain('Personal · Recibe WhatsApp')
    expect(rows[1]!.text()).toContain('Sin WhatsApp')
  })

  it('does not offer to delete the only number', async () => {
    phones.value = [phone('p1', true)]
    const wrapper = await mountSection()

    await wrapper.findAll('.phones-section__row')[0]!.trigger('click')
    await flushPromises()

    expect(buttonNamed(wrapper, 'Eliminar')).toBeUndefined()
  })

  it('asks before deleting, and says it was deleted', async () => {
    remove.mockResolvedValue({ id: 'p2' })
    const wrapper = await mountSection()

    await wrapper.findAll('.phones-section__row')[1]!.trigger('click')
    await flushPromises()
    await buttonNamed(wrapper, 'Eliminar')!.trigger('click')
    await flushPromises()

    expect(remove).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alertdialog"]').text()).toContain('¿Eliminar este teléfono?')
    await buttonNamed(wrapper, 'Eliminar teléfono')!.trigger('click')
    await flushPromises()

    expect(remove).toHaveBeenCalledWith('p2')
    expect(success).toHaveBeenCalledWith('Teléfono eliminado.')
  })

  it('adds a number with its code', async () => {
    add.mockResolvedValue({ id: 'p3' })
    const wrapper = await mountSection()

    await buttonNamed(wrapper, 'Agregar teléfono')!.trigger('click')
    await flushPromises()
    await wrapper.get('#telefono-numero').setValue('987654321')
    await wrapper.get('#telefono-numero').trigger('input')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()

    expect(add).toHaveBeenCalledWith({
      phoneNumber: '+593987654321',
      label: undefined,
      isWhatsapp: true,
    })
    expect(success).toHaveBeenCalledWith('Teléfono guardado.')
  })

  it('tells the buyer when an order in progress took the new number', async () => {
    add.mockResolvedValue({ id: 'p3', syncedOrders: 1 })
    const wrapper = await mountSection()

    await buttonNamed(wrapper, 'Agregar teléfono')!.trigger('click')
    await flushPromises()
    await wrapper.get('#telefono-numero').setValue('987654321')
    await wrapper.get('#telefono-numero').trigger('input')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()

    expect(success).toHaveBeenCalledWith(
      'Teléfono guardado. También lo actualizamos en tu pedido en curso.',
    )
  })

  // H-PE-03: a number already on the list is a "no" with its reason, never "try again".
  it("says the number is already registered, in the server's words", async () => {
    add.mockRejectedValue(
      new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 422,
        data: {
          error: {
            code: 'BUSINESS_RULE',
            messageKey: 'user_phone.duplicate_number',
            message: 'Ya registraste este número de teléfono',
          },
        },
        headers: {},
        config: {},
      } as AxiosResponse),
    )
    const wrapper = await mountSection()

    await buttonNamed(wrapper, 'Agregar teléfono')!.trigger('click')
    await flushPromises()
    await wrapper.get('#telefono-numero').setValue('997001313')
    await wrapper.get('#telefono-numero').trigger('input')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Ya registraste este número de teléfono')
    expect(wrapper.text()).not.toContain('Intenta de nuevo en un momento.')
    expect(success).not.toHaveBeenCalled()
  })

  it('refuses an Ecuadorian number that is one digit short, naming the code', async () => {
    const wrapper = await mountSection()

    await buttonNamed(wrapper, 'Agregar teléfono')!.trigger('click')
    await flushPromises()
    await wrapper.get('#telefono-numero').setValue('99123456')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()

    expect(document.getElementById('telefono-numero-error')?.textContent?.trim()).toBe(
      'Ese número no es un celular válido para el código +593.',
    )
    expect(add).not.toHaveBeenCalled()
  })

  it('asks the input for real numbers, not only for a possible length, and gives no fixed example', async () => {
    const wrapper = await mountSection()

    await buttonNamed(wrapper, 'Agregar teléfono')!.trigger('click')
    await flushPromises()

    expect(phoneInputOptions).toHaveBeenLastCalledWith(
      expect.objectContaining({
        usePreciseValidation: true,
        allowedNumberTypes: ['MOBILE'],
        strictMode: true,
        initialCountry: 'ec',
      }),
    )
    expect(wrapper.get('#telefono-numero').attributes('placeholder')).toBeUndefined()
  })

  it('starts a new number on the code of the country the buyer lives in', async () => {
    profileCountryId.value = 47
    add.mockResolvedValue({ id: 'p3' })
    const wrapper = await mountSection()

    await buttonNamed(wrapper, 'Agregar teléfono')!.trigger('click')
    await flushPromises()
    expect(phoneInputOptions).toHaveBeenLastCalledWith(
      expect.objectContaining({ initialCountry: 'co' }),
    )

    // A number that would be right in Ecuador is not in Colombia: the error names +57.
    await wrapper.get('#telefono-numero').setValue('991234567')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()
    expect(document.getElementById('telefono-numero-error')?.textContent?.trim()).toBe(
      'Ese número no es un celular válido para el código +57.',
    )

    await wrapper.get('#telefono-numero').setValue('3001234567')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()
    expect(add).toHaveBeenCalledWith({
      phoneNumber: '+573001234567',
      label: undefined,
      isWhatsapp: true,
    })
  })

  it('opens a saved number on its own code, whatever the country of residence', async () => {
    phones.value = [{ ...phone('p1', true), phoneNumber: '+573001234567' }]
    const wrapper = await mountSection()

    await wrapper.findAll('.phones-section__row')[0]!.trigger('click')
    await flushPromises()
    await wrapper.get('#telefono-numero').setValue('300123456')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()

    expect(document.getElementById('telefono-numero-error')?.textContent?.trim()).toBe(
      'Ese número no es un celular válido para el código +57.',
    )
  })

  // The input only announces validity when it changes: a saved number that was never valid
  // must not pass as valid while it is rewritten into another wrong one.
  it('refuses a wrong number written over a saved one that was already wrong', async () => {
    phones.value = [{ ...phone('p1', true), phoneNumber: '+59399123456' }]
    const wrapper = await mountSection()

    await wrapper.findAll('.phones-section__row')[0]!.trigger('click')
    await flushPromises()
    await wrapper.get('#telefono-numero').setValue('9912345')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()

    expect(document.getElementById('telefono-numero-error')?.textContent?.trim()).toBe(
      'Ese número no es un celular válido para el código +593.',
    )
    expect(update).not.toHaveBeenCalled()
  })

  it('names an empty number', async () => {
    const wrapper = await mountSection()

    await buttonNamed(wrapper, 'Agregar teléfono')!.trigger('click')
    await flushPromises()
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Escribe tu número.')
    expect(add).not.toHaveBeenCalled()
  })

  it('puts the focus on the number, drops the error once it is written, and says it again if cleared', async () => {
    const wrapper = await mountSection()
    const errorText = () =>
      document.getElementById('telefono-numero-error')?.textContent?.trim() ?? null

    await buttonNamed(wrapper, 'Agregar teléfono')!.trigger('click')
    await flushPromises()
    // The sheet's focus trap needs a layout jsdom does not have: the call is what is checked here,
    // the focus itself in the browser.
    const focus = vi.spyOn(wrapper.get('#telefono-numero').element as HTMLElement, 'focus')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()
    expect(errorText()).toBe('Escribe tu número.')
    expect(focus).toHaveBeenCalled()

    await wrapper.get('#telefono-numero').setValue('991234567')
    await flushPromises()
    expect(errorText()).toBeNull()

    await wrapper.get('#telefono-numero').setValue('')
    await buttonNamed(wrapper, 'Guardar teléfono')!.trigger('click')
    await flushPromises()
    expect(errorText()).toBe('Escribe tu número.')
    expect(add).not.toHaveBeenCalled()
  })
})

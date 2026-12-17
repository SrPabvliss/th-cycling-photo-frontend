import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

import PhoneSheet from './PhoneSheet.vue'

vi.mock('intl-tel-input/styles', () => ({}))
// The real phone input is checked in phone-input.spec.ts and, with this sheet, in
// use-phone-sheet.spec.ts. This one never announces validity: only asking it tells.
const precise = vi.fn<() => boolean | null>()
const phoneInputOptions = vi.fn()
let hasInstance = true
vi.mock('intl-tel-input/vueWithUtils', () => ({
  default: defineComponent({
    props: {
      options: { type: Object, default: () => ({}) },
      usePreciseValidation: Boolean,
      value: { type: String, default: '' },
    },
    emits: ['changeNumber', 'changeValidity'],
    setup(props, { expose }) {
      phoneInputOptions({ ...props.options, usePreciseValidation: props.usePreciseValidation })
      expose({ instance: hasInstance ? { isValidNumberPrecise: precise } : null })
      return () => h('input', { type: 'tel', value: props.value })
    },
  }),
}))

// NModal teleports its content; render the slots inline so the sheet is reachable.
const NModalStub = defineComponent({
  template: '<div><slot /><slot name="footer" /></div>',
})

function mountSheet(props: Record<string, unknown> = {}) {
  return mount(PhoneSheet, {
    props: {
      show: true,
      phoneNumber: '+59399123456',
      label: '',
      isValid: true,
      isWhatsapp: true,
      makePrimary: false,
      title: 'Editar teléfono',
      isAddMode: false,
      showMakePrimary: false,
      canSubmit: true,
      isSaving: false,
      ...props,
    },
    global: { stubs: { Modal: NModalStub } },
  })
}

const saveButton = (wrapper: ReturnType<typeof mountSheet>) =>
  wrapper.findAll('button').find((button) => button.text() === 'Guardar')!

describe('PhoneSheet', () => {
  afterEach(() => {
    precise.mockReset()
    phoneInputOptions.mockClear()
    hasInstance = true
  })

  it('asks the input whether the number is valid as it is sent, whatever it heard before', async () => {
    precise.mockReturnValue(false)
    const wrapper = mountSheet({ isValid: true })

    await saveButton(wrapper).trigger('click')

    expect(precise).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('save')).toEqual([[false]])
  })

  it('says a number is valid when the input says so', async () => {
    precise.mockReturnValue(true)
    const wrapper = mountSheet({ isValid: false })

    await saveButton(wrapper).trigger('click')

    expect(wrapper.emitted('save')).toEqual([[true]])
  })

  it('goes by what it heard last when the input cannot be asked', async () => {
    hasInstance = false
    const wrapper = mountSheet({ isValid: false })

    await saveButton(wrapper).trigger('click')

    expect(wrapper.emitted('save')).toEqual([[false]])
  })

  it('shows the error of the number under it, and nothing when there is none', async () => {
    const wrapper = mountSheet({ numberError: 'El número de teléfono no es válido.' })

    expect(wrapper.get('[role="alert"]').text()).toBe('El número de teléfono no es válido.')

    await wrapper.setProps({ numberError: null })
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('asks the phone input for real mobile numbers', () => {
    mountSheet()

    expect(phoneInputOptions).toHaveBeenLastCalledWith(
      expect.objectContaining({
        usePreciseValidation: true,
        allowedNumberTypes: ['MOBILE'],
        strictMode: true,
      }),
    )
  })
})

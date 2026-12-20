import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { h, ref } from 'vue'
import IntlTelInput from 'intl-tel-input/vueWithUtils'

import { MOBILE_PHONE_INPUT_OPTIONS, PHONE_INPUT_OPTIONS } from './phone-input'

// The real phone input with the options of the fields that take a mobile only, read the way the
// forms read it (precise validation). The api refuses what is refused here, and takes what is
// taken here. The phones of an organizer's business keep the shared options: any kind of line.
interface IPhoneInstance {
  getNumber(): string
  isValidNumber(): boolean | null
  isValidNumberPrecise(): boolean | null
  setCountry(iso2: string): void
}

const mounted: VueWrapper[] = []
// Inside a host element, as in every form: the input cleans up after itself from its parent.
function mountPhone(props: Record<string, unknown> = {}) {
  const phone = ref<{ instance: IPhoneInstance } | null>(null)
  const host = mount(
    {
      render: () =>
        h('div', [
          h(IntlTelInput, {
            ref: phone,
            options: MOBILE_PHONE_INPUT_OPTIONS,
            usePreciseValidation: true,
            ...props,
          }),
        ]),
    },
    { attachTo: document.body },
  )
  mounted.push(host)
  const validity = () =>
    host.getComponent(IntlTelInput).emitted('changeValidity')?.slice(-1)[0]?.[0]
  return { input: host.get('input[type="tel"]'), instance: phone.value!.instance, validity }
}

describe('mobile phone input options', () => {
  afterEach(() => {
    while (mounted.length) mounted.pop()!.unmount()
  })

  it.each([
    ['Ecuador', 'ec', '991234567', '+593991234567'],
    ['Colombia', 'co', '3001234567', '+573001234567'],
    ['Peru', 'pe', '912345678', '+51912345678'],
    ['Bolivia', 'bo', '71234567', '+59171234567'],
    ['Chile', 'cl', '961234567', '+56961234567'],
    ['Argentina', 'ar', '91123456789', '+5491123456789'],
    ['Venezuela', 've', '4121234567', '+584121234567'],
    ['Mexico', 'mx', '5512345678', '+525512345678'],
    ['the United States', 'us', '2025550123', '+12025550123'],
    ['Spain', 'es', '612345678', '+34612345678'],
    ['Brazil', 'br', '11912345678', '+5511912345678'],
  ])('takes a mobile number of %s', async (_country, iso2, typed, e164) => {
    const { input, instance, validity } = mountPhone({
      options: { ...MOBILE_PHONE_INPUT_OPTIONS, initialCountry: iso2 },
    })

    await input.setValue(typed)

    expect(instance.getNumber()).toBe(e164)
    expect(validity()).toBe(true)
  })

  it.each([
    ['an Ecuadorian mobile one digit short', 'ec', '99123456'],
    ['a Peruvian mobile one digit short', 'pe', '91234567'],
    ['a Colombian mobile one digit short', 'co', '300123456'],
    ['an Ecuadorian fixed line', 'ec', '22345678'],
    ['a Spanish fixed line', 'es', '912345678'],
    ['a United States number with an area code that does not exist', 'us', '0925550123'],
  ])('refuses %s', async (_what, iso2, typed) => {
    const { input, instance, validity } = mountPhone({
      options: { ...MOBILE_PHONE_INPUT_OPTIONS, initialCountry: iso2 },
    })

    await input.setValue(typed)

    expect(instance.isValidNumberPrecise()).toBe(false)
    // The input only announces validity when it changes: it never became valid.
    expect(validity()).toBeUndefined()
  })

  it('would let the short Ecuadorian number through on length alone', async () => {
    const { input, instance } = mountPhone()

    await input.setValue('99123456')

    // Eight digits is a possible length in Ecuador (a fixed line): why the forms ask precisely.
    expect(instance.isValidNumber()).toBe(true)
  })

  it('takes the Ecuadorian mobile written with its leading zero', async () => {
    const { input, instance, validity } = mountPhone()

    await input.setValue('0991234567')

    expect(instance.getNumber()).toBe('+593991234567')
    expect(validity()).toBe(true)
  })

  it('shows the mobile example of the selected country, and changes it with the code', () => {
    const { input, instance } = mountPhone()

    expect(input.attributes('placeholder')).toBe('99 123 4567')
    instance.setCountry('co')
    expect(input.attributes('placeholder')).toBe('321 1234567')
    instance.setCountry('pe')
    expect(input.attributes('placeholder')).toBe('912 345 678')
  })

  it('opens a saved number on its own code', () => {
    const { instance } = mountPhone({ value: '+573001234567' })

    expect(document.querySelector('.iti__selected-dial-code')?.textContent).toBe('+57')
    expect(instance.isValidNumberPrecise()).toBe(true)
  })
})

describe('shared phone input options', () => {
  afterEach(() => {
    while (mounted.length) mounted.pop()!.unmount()
  })

  it('adds only the kind of line to make the mobile ones', () => {
    expect(PHONE_INPUT_OPTIONS).not.toHaveProperty('allowedNumberTypes')
    expect(MOBILE_PHONE_INPUT_OPTIONS).toEqual({
      ...PHONE_INPUT_OPTIONS,
      allowedNumberTypes: ['MOBILE'],
    })
  })

  it.each([
    ['an Ecuadorian fixed line', 'ec', '22345678', '+59322345678'],
    ['a Spanish fixed line', 'es', '912345678', '+34912345678'],
    ['a long German fixed line', 'de', '30123456789012', '+4930123456789012'],
    ['an Italian fixed line', 'it', '06123456789', '+3906123456789'],
  ])('takes %s in a business phone', async (_what, iso2, typed, e164) => {
    const { input, instance } = mountPhone({
      options: { ...PHONE_INPUT_OPTIONS, initialCountry: iso2 },
    })

    await input.setValue(typed)

    expect(instance.getNumber()).toBe(e164)
    expect(instance.isValidNumberPrecise()).toBe(true)
  })

  // Strict mode stops the key that would go past the longest number of the kinds allowed.
  async function isNextDigitStopped(options: object, iso2: string, typed: string) {
    const { input } = mountPhone({ options: { ...options, initialCountry: iso2 } })
    await input.setValue(typed)
    const element = input.element as HTMLInputElement
    element.setSelectionRange(typed.length, typed.length)
    const key = new KeyboardEvent('keydown', { key: '1', bubbles: true, cancelable: true })
    element.dispatchEvent(key)
    return key.defaultPrevented
  }

  it.each([
    ['German', 'de', '30123456789'],
    ['Italian', 'it', '06123456789'],
  ])(
    'lets a %s fixed line go on past the length of a mobile, which a mobile field stops',
    async (_what, iso2, typed) => {
      expect(await isNextDigitStopped(PHONE_INPUT_OPTIONS, iso2, typed)).toBe(false)
      expect(await isNextDigitStopped(MOBILE_PHONE_INPUT_OPTIONS, iso2, typed)).toBe(true)
    },
  )
})

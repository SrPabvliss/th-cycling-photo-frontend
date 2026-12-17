import { describe, expect, it } from 'vitest'

import { buildWhatsAppNumber, isMobilePhoneValid, isPhoneValid } from './phone.utils'

describe('isPhoneValid', () => {
  it('accepts a complete Ecuadorian mobile in E.164', () => {
    expect(isPhoneValid('+593984198999')).toBe(true)
  })

  it('rejects an Ecuadorian mobile that is one digit short', () => {
    expect(isPhoneValid('+59398419899')).toBe(false)
  })

  it('rejects a national-format number with no country code', () => {
    expect(isPhoneValid('098419899')).toBe(false)
  })

  it('rejects an empty value', () => {
    expect(isPhoneValid('')).toBe(false)
  })
})

describe('isMobilePhoneValid', () => {
  it.each([
    ['Ecuador', '+593991234567'],
    ['Colombia', '+573001234567'],
    ['Peru', '+51912345678'],
    ['Bolivia', '+59171234567'],
    ['Chile', '+56961234567'],
    ['Argentina', '+5491123456789'],
    ['Venezuela', '+584121234567'],
    ['Mexico', '+525512345678'],
    ['the United States', '+12025550123'],
    ['Spain', '+34612345678'],
    ['Brazil', '+5511912345678'],
  ])('accepts a mobile number of %s', (_country, number) => {
    expect(isMobilePhoneValid(number)).toBe(true)
  })

  it.each([
    ['an Ecuadorian mobile one digit short', '+59399123456'],
    ['a Peruvian mobile one digit short', '+5191234567'],
    ['a Colombian mobile one digit short', '+57300123456'],
    ['an Ecuadorian fixed line', '+59322345678'],
    ['a Spanish fixed line', '+34912345678'],
    ['a United States number with an area code that does not exist', '+10925550123'],
    ['a number with no country code', '0991234567'],
    ['an empty value', ''],
  ])('rejects %s', (_what, number) => {
    expect(isMobilePhoneValid(number)).toBe(false)
  })

  it('is stricter than isPhoneValid only about the kind of line', () => {
    expect(isPhoneValid('+59322345678')).toBe(true)
    expect(isMobilePhoneValid('+59322345678')).toBe(false)
  })
})

describe('buildWhatsAppNumber', () => {
  it('keeps a valid number in E.164', () => {
    expect(buildWhatsAppNumber('+593984198999')).toBe('+593984198999')
  })

  it('falls back to the raw value when the number cannot be parsed', () => {
    expect(buildWhatsAppNumber('098419899')).toBe('098419899')
  })
})

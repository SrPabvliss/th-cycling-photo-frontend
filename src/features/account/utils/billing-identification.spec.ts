import { describe, expect, it } from 'vitest'

import {
  defaultIdTypeOfCountry,
  defaultIdTypeOfOrigin,
  idTypesOfOrigin,
  isWellFormedIdNumber,
  normalizeIdNumber,
  originOfIdType,
} from './billing-identification'

describe('normalizeIdNumber', () => {
  it('turns a passport into uppercase letters and digits', () => {
    expect(normalizeIdNumber('passport', 'ab-123 45')).toBe('AB12345')
  })

  it('keeps the dots and hyphens of a document of another country', () => {
    expect(normalizeIdNumber('foreign_id', ' 12.345.678-k ')).toBe('12.345.678-K')
    expect(normalizeIdNumber('foreign_id', '12 345\t678 z')).toBe('12345678Z')
  })

  it('only trims a cédula or a RUC', () => {
    expect(normalizeIdNumber('national_id', ' 1710034065 ')).toBe('1710034065')
    expect(normalizeIdNumber('ruc', '1790012345001 ')).toBe('1790012345001')
  })
})

describe('isWellFormedIdNumber', () => {
  it('wants ten digits for a cédula', () => {
    expect(isWellFormedIdNumber('national_id', '171003406')).toBe(false)
    expect(isWellFormedIdNumber('national_id', '1710034065')).toBe(true)
  })

  it('wants thirteen digits for a RUC', () => {
    expect(isWellFormedIdNumber('ruc', '1790012345001')).toBe(true)
    expect(isWellFormedIdNumber('ruc', '1710034065')).toBe(false)
  })

  it('wants up to twenty letters or digits for a passport', () => {
    expect(isWellFormedIdNumber('passport', 'AB12345')).toBe(true)
    expect(isWellFormedIdNumber('passport', 'A'.repeat(21))).toBe(false)
    expect(isWellFormedIdNumber('passport', '')).toBe(false)
  })

  it('takes a cédula or a RUC with its exact number of digits only', () => {
    expect(isWellFormedIdNumber('national_id', '17100340651')).toBe(false)
    expect(isWellFormedIdNumber('national_id', '171003406A')).toBe(false)
    expect(isWellFormedIdNumber('ruc', '179001234500')).toBe(false)
    expect(isWellFormedIdNumber('ruc', '17900123450011')).toBe(false)
  })

  it('refuses dots and hyphens in a passport, and takes twenty characters', () => {
    expect(isWellFormedIdNumber('passport', 'A'.repeat(20))).toBe(true)
    expect(isWellFormedIdNumber('passport', 'AB.123')).toBe(false)
  })

  it('wants up to twenty letters, digits, dots or hyphens for a document of another country', () => {
    expect(isWellFormedIdNumber('foreign_id', '12.345.678-K')).toBe(true)
    expect(isWellFormedIdNumber('foreign_id', 'A')).toBe(true)
    expect(isWellFormedIdNumber('foreign_id', '1'.repeat(20))).toBe(true)
    expect(isWellFormedIdNumber('foreign_id', '1'.repeat(21))).toBe(false)
    expect(isWellFormedIdNumber('foreign_id', '')).toBe(false)
  })

  it('refuses any other sign in a document of another country', () => {
    expect(isWellFormedIdNumber('foreign_id', normalizeIdNumber('foreign_id', 'muñoz1'))).toBe(
      false,
    )
    expect(isWellFormedIdNumber('foreign_id', '12/345')).toBe(false)
    expect(isWellFormedIdNumber('foreign_id', '12_345')).toBe(false)
  })

  it('wants at least one letter or digit in a document of another country', () => {
    expect(isWellFormedIdNumber('foreign_id', '-')).toBe(false)
    expect(isWellFormedIdNumber('foreign_id', '...')).toBe(false)
    expect(isWellFormedIdNumber('foreign_id', '.-.')).toBe(false)
    expect(isWellFormedIdNumber('foreign_id', '.'.repeat(20))).toBe(false)
    expect(isWellFormedIdNumber('foreign_id', '-1')).toBe(true)
    expect(isWellFormedIdNumber('foreign_id', '.'.repeat(19) + 'K')).toBe(true)
  })
})

describe('the origin of a document', () => {
  it('puts the cédula and the RUC in Ecuador, the other two abroad', () => {
    expect(originOfIdType('national_id')).toBe('ecuador')
    expect(originOfIdType('ruc')).toBe('ecuador')
    expect(originOfIdType('passport')).toBe('foreign')
    expect(originOfIdType('foreign_id')).toBe('foreign')
    expect(idTypesOfOrigin('ecuador')).toEqual(['national_id', 'ruc'])
    expect(idTypesOfOrigin('foreign')).toEqual(['passport', 'foreign_id'])
  })

  it('starts each origin on its most common kind', () => {
    expect(defaultIdTypeOfOrigin('ecuador')).toBe('national_id')
    expect(defaultIdTypeOfOrigin('foreign')).toBe('foreign_id')
  })

  it('starts a buyer of another country on their own document, anyone else on the cédula', () => {
    expect(defaultIdTypeOfCountry('EC')).toBe('national_id')
    expect(defaultIdTypeOfCountry('ec')).toBe('national_id')
    expect(defaultIdTypeOfCountry(null)).toBe('national_id')
    expect(defaultIdTypeOfCountry(undefined)).toBe('national_id')
    expect(defaultIdTypeOfCountry('CO')).toBe('foreign_id')
  })
})

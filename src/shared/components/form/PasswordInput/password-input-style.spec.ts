import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// FormField styles the inputs of its own slot; the one of a password is a level deeper, so it
// repeats that look. The two must not drift apart.
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
const field = read('src/shared/components/form/FormField/FormField.vue')
const password = read('src/shared/components/form/PasswordInput/PasswordInput.vue')

const escape = (selector: string) => selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const declarations = (source: string, selector: string) => {
  const body = source.match(new RegExp(`${escape(selector)}[^{]*\\{([^}]*)\\}`))?.[1] ?? ''
  return Object.fromEntries(
    body
      .split(';')
      .map((each) => each.trim())
      .filter(Boolean)
      .map((each) => {
        const at = each.indexOf(':')
        return [each.slice(0, at).trim(), each.slice(at + 1).trim()]
      }),
  )
}

describe('password input look', () => {
  it('rests like any other field, with room for the eye', () => {
    const { padding, ...resting } = declarations(field, '.form-field :slotted(input:where(')
    const own = declarations(password, '.password-input__control')

    expect(padding).toBe('0 var(--tt-space-3)')
    expect(own).toMatchObject(resting)
    expect(own['padding-block']).toBe('0')
    expect(own['padding-inline']).toBe('var(--tt-space-3) var(--tt-control-m)')
  })

  it('takes the focus and the error like any other field', () => {
    expect(declarations(password, '.password-input__control:focus')).toEqual(
      declarations(field, '.form-field :slotted(input:focus)'),
    )
    expect(declarations(password, ".password-input__control[aria-invalid='true']")).toEqual(
      declarations(field, '.form-field--error :slotted(input)'),
    )
    expect(declarations(password, ".password-input__control[aria-invalid='true']:focus")).toEqual(
      declarations(field, '.form-field--error :slotted(input:focus)'),
    )
  })

  it('gives the eye a target a finger can hit', () => {
    const toggle = declarations(password, '.password-input__toggle')

    // 44px wide and as tall as the field (52px).
    expect(toggle['inline-size']).toBe('var(--tt-control-m)')
    expect(toggle['inset-block']).toBe('0')
  })
})

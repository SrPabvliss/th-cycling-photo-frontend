import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

import FormField from '../FormField/FormField.vue'
import PasswordInput from './PasswordInput.vue'

const mountInput = (attrs: Record<string, unknown> = {}) =>
  mount(PasswordInput, { attrs: { id: 'f-password', ...attrs } })

describe('PasswordInput', () => {
  it('starts hidden and offers to show it', () => {
    const wrapper = mountInput()
    const toggle = wrapper.get('button')

    expect(wrapper.get('input').attributes('type')).toBe('password')
    expect(toggle.attributes('aria-label')).toBe('Mostrar contraseña')
    // The name already says what the button will do: a pressed state would say it twice.
    expect(toggle.attributes('aria-pressed')).toBeUndefined()
    expect(toggle.attributes('aria-controls')).toBe('f-password')
  })

  it('shows what was typed, and hides it again', async () => {
    const wrapper = mountInput()
    const toggle = wrapper.get('button')

    await toggle.trigger('click')
    expect(wrapper.get('input').attributes('type')).toBe('text')
    expect(toggle.attributes('aria-label')).toBe('Ocultar contraseña')
    expect(toggle.attributes('aria-pressed')).toBeUndefined()

    await toggle.trigger('click')
    expect(wrapper.get('input').attributes('type')).toBe('password')
    expect(toggle.attributes('aria-label')).toBe('Mostrar contraseña')
  })

  it('keeps what was typed when it changes how it shows', async () => {
    const wrapper = mountInput()

    await wrapper.get('input').setValue('Secreta123')
    await wrapper.get('button').trigger('click')

    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('Secreta123')
  })

  it('does not send the form it is in', async () => {
    const submit = vi.fn((event: Event) => event.preventDefault())
    const wrapper = mount(
      { render: () => h('form', { onSubmit: submit }, [h(PasswordInput)]) },
      {
        attachTo: document.body,
      },
    )

    expect(wrapper.get('button').attributes('type')).toBe('button')
    ;(wrapper.get('button').element as HTMLButtonElement).click()

    expect(submit).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('leaves the focus in the input when the eye is pressed with the pointer', () => {
    const wrapper = mountInput()
    const pressed = new MouseEvent('mousedown', { bubbles: true, cancelable: true })

    wrapper.get('button').element.dispatchEvent(pressed)

    expect(pressed.defaultPrevented).toBe(true)
  })

  it('hands the input what a plain one would take', async () => {
    const onInput = vi.fn()
    const onBlur = vi.fn()
    const wrapper = mountInput({
      autocomplete: 'current-password',
      'aria-describedby': 'f-password-error',
      'aria-invalid': true,
      value: 'abc',
      onInput,
      onBlur,
    })
    const input = wrapper.get('input')

    expect(wrapper.element.id).toBe('')
    expect(input.attributes('id')).toBe('f-password')
    expect(input.attributes('autocomplete')).toBe('current-password')
    expect(input.attributes('aria-describedby')).toBe('f-password-error')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect((input.element as HTMLInputElement).value).toBe('abc')

    await input.setValue('abcd')
    await input.trigger('blur')

    expect(onInput).toHaveBeenCalledTimes(1)
    expect((onInput.mock.calls[0]![0] as Event).target).toBe(input.element)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it('never lets the type it was given win over the eye', () => {
    const wrapper = mountInput({ type: 'email' })

    expect(wrapper.get('input').attributes('type')).toBe('password')
  })

  it('takes the label, the error and the hint of the field it is in', () => {
    const wrapper = mount(FormField, {
      props: { id: 'f-password', label: 'Contraseña', error: 'Escribe tu contraseña.' },
      slots: {
        default: (slot: { id: string; describedby?: string; invalid?: boolean }) =>
          h(PasswordInput, {
            id: slot.id,
            'aria-describedby': slot.describedby,
            'aria-invalid': slot.invalid,
          }),
      },
    })

    expect(wrapper.get('label').attributes('for')).toBe(wrapper.get('input').attributes('id'))
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('input').attributes('aria-describedby')).toBe('f-password-error')
  })

  it('toggles each field on its own', async () => {
    const wrapper = mount({
      render: () => h('div', [h(PasswordInput, { id: 'a' }), h(PasswordInput, { id: 'b' })]),
    })

    await wrapper.findAll('button')[0]!.trigger('click')

    expect(wrapper.get('#a').attributes('type')).toBe('text')
    expect(wrapper.get('#b').attributes('type')).toBe('password')
  })
})

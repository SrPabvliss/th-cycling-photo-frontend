import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import SectionSwitch from './SectionSwitch.vue'

const options = [
  { value: 'orders', label: 'Compras' },
  { value: 'recaps', label: 'Recaps' },
]

const mountSwitch = (modelValue = 'orders') =>
  mount(SectionSwitch, {
    props: { label: 'Secciones', options, modelValue },
    attachTo: document.body,
  })

describe('SectionSwitch', () => {
  it('is a tab list with the open section selected, the only one in the tab order', () => {
    const wrapper = mountSwitch()
    const tabs = wrapper.findAll('[role="tab"]')

    expect(wrapper.attributes('role')).toBe('tablist')
    expect(wrapper.attributes('aria-label')).toBe('Secciones')
    expect(tabs.map((tab) => tab.attributes('aria-selected'))).toEqual(['true', 'false'])
    expect(tabs.map((tab) => tab.attributes('tabindex'))).toEqual(['0', '-1'])
    wrapper.unmount()
  })

  it('asks for the section that was pressed', async () => {
    const wrapper = mountSwitch()

    await wrapper.findAll('[role="tab"]')[1]!.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['recaps']])
    wrapper.unmount()
  })

  it('moves with the arrow keys, around the ends', async () => {
    const wrapper = mountSwitch()

    await wrapper.trigger('keydown', { key: 'ArrowRight' })
    await wrapper.trigger('keydown', { key: 'ArrowLeft' })

    expect(wrapper.emitted('update:modelValue')).toEqual([['recaps'], ['recaps']])
    wrapper.unmount()
  })
})

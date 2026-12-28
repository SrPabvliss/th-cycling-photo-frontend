import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import RaffleArea from './RaffleArea.vue'

describe('RaffleArea', () => {
  it('renders its slot inside the client area', () => {
    const wrapper = mount(RaffleArea, { slots: { default: '<p class="inside">Sorteos</p>' } })
    const area = wrapper.find('[data-tt-area="client"]')
    expect(area.exists()).toBe(true)
    expect(area.find('.inside').text()).toBe('Sorteos')
  })
})

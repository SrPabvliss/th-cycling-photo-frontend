import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

import type {
  IRaffleWinner,
  IRaffleWinnerPerson,
} from '../../../types/responses/raffle-winners.response'

vi.mock('../../../composables/mutations/use-update-prize-status', () => ({
  useUpdatePrizeStatus: () => ({ mutateAsync: vi.fn(), isPending: ref(false) }),
}))
vi.mock('../../../composables/mutations/use-add-prize-note', () => ({
  useAddPrizeNote: () => ({ mutateAsync: vi.fn(), isPending: ref(false) }),
}))
const respond = vi.fn()
const release = vi.fn()
vi.mock('../../../composables/mutations/use-respond-round', () => ({
  useRespondRound: () => ({ mutateAsync: respond, isPending: ref(false) }),
}))
vi.mock('../../../composables/mutations/use-release-round', () => ({
  useReleaseRound: () => ({ mutateAsync: release, isPending: ref(false) }),
}))

import WinnerCard from './WinnerCard.vue'

const PHONE = '0987654321'
const EMAIL = 'daniela.mora@correo.ec'

function row(prizeId = 'p1'): IRaffleWinner & { winner: IRaffleWinnerPerson } {
  return {
    prize: { id: prizeId, position: 1, name: 'Bicicleta', photoUrl: null, status: 'to_contact' },
    winner: {
      roundId: 'r1',
      roundSeq: 4,
      wonAt: new Date('2026-12-31T20:00:00Z'),
      ticketNumber: 146,
      firstName: 'Daniela',
      lastName: 'Mora',
      place: 'Ambato, Tungurahua',
      eventName: 'Vuelta Ambato',
      email: EMAIL,
      phone: PHONE,
      bibNumber: '210',
      photoUrl: null,
      photoFilename: null,
      paidAt: new Date('2026-03-10T15:00:00Z'),
      ticketNumbers: [146, 147],
      deadlineAt: null,
      respondedAt: null,
      isAlternate: false,
      alternateRank: null,
    },
    notes: [],
    alternates: [],
    released: [],
    response: { window: 'during_live', minutes: 10, alternatesPerPrize: 0 },
  }
}

function mountCard(r = row(), nowMs?: number) {
  return mount(WinnerCard, {
    props: { raffleId: 'raffle-1', raffleName: 'Fin de año', row: r, canManage: true, nowMs },
  })
}

/** After the stream, 48 hours, with two alternates waiting. */
function afterLiveRow(status: 'to_contact' | 'undeliverable' = 'to_contact') {
  const r = row()
  r.prize.status = status
  r.response = { window: 'after_live', minutes: 2880, alternatesPerPrize: 2 }
  r.winner.deadlineAt = new Date('2027-01-03T01:00:00Z')
  r.alternates = [
    {
      roundId: 'a1',
      rank: 1,
      ticketNumber: 43,
      firstName: 'Camila',
      lastName: 'Torres',
      place: null,
    },
    {
      roundId: 'a2',
      rank: 2,
      ticketNumber: 188,
      firstName: 'Joel',
      lastName: 'Naranjo',
      place: null,
    },
  ]
  return r
}

const BEFORE_DEADLINE = new Date('2027-01-01T08:00:00Z').getTime()
const AFTER_DEADLINE = new Date('2027-01-03T02:00:00Z').getTime()

describe('WinnerCard contact', () => {
  it('keeps the phone and the email off the card until «Ver contacto»', async () => {
    const wrapper = mountCard()
    expect(wrapper.text()).not.toContain(PHONE)
    expect(wrapper.text()).not.toContain(EMAIL)

    const reveal = wrapper.get('button[aria-expanded]')
    expect(reveal.text()).toBe('Ver contacto')
    await reveal.trigger('click')

    expect(wrapper.get('[data-test="contact"]').text()).toContain(PHONE)
    expect(wrapper.get('[data-test="contact"]').text()).toContain(EMAIL)
    expect(reveal.attributes('aria-expanded')).toBe('true')
    expect(reveal.text()).toBe('Ocultar contacto')
  })

  it('WhatsApp and Correo work without showing the raw values', () => {
    const wrapper = mountCard()
    const links = wrapper.findAll('a')
    expect(links.find((a) => a.text() === 'Escribir por WhatsApp')?.attributes('href')).toMatch(
      /^https:\/\/wa\.me\/\d+\?text=/,
    )
    expect(links.find((a) => a.text() === 'Escribir correo')?.attributes('href')).toMatch(
      /^mailto:daniela\.mora@correo\.ec\?/,
    )
    expect(wrapper.find('[data-test="contact"]').exists()).toBe(false)
  })

  it('hides the contact again when another winner opens', async () => {
    const wrapper = mountCard()
    await wrapper.get('button[aria-expanded]').trigger('click')
    expect(wrapper.find('[data-test="contact"]').exists()).toBe(true)

    await wrapper.setProps({ row: row('p2') })
    expect(wrapper.find('[data-test="contact"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain(PHONE)
  })
})

describe('WinnerCard paid line', () => {
  it('shows «Placa · pagado» with a bib and only «Pagado» without one', () => {
    expect(mountCard().text()).toContain('Placa · pagado210 · 10 mar 2026')
    const noBib = row()
    noBib.winner.bibNumber = null
    const text = mountCard(noBib).text()
    expect(text).not.toContain('Placa')
    expect(text).not.toContain('—')
    expect(text).toContain('Pagado10 mar 2026')
  })
})

describe('WinnerCard response', () => {
  it('shows until when the holder answers, the alternates and «Respondió»', async () => {
    const wrapper = mountCard(afterLiveRow(), BEFORE_DEADLINE)
    const answer = wrapper.get('[data-test="answer"]').text()
    expect(answer).toContain('Responde hasta2 ene, 20:00 · quedan 41 h')
    expect(answer).toContain('Suplente 1Camila Torres · ticket 43')
    expect(answer).toContain('Suplente 2Joel Naranjo · ticket 188')
    const button = wrapper.findAll('button').find((b) => b.text() === 'Respondió')!
    await button.trigger('click')
    expect(respond).toHaveBeenCalledWith('r1')
  })

  it('offers the next alternate only when the time ran out or the prize cannot be delivered', async () => {
    const pass = (w: ReturnType<typeof mountCard>) =>
      w.findAll('button').find((b) => b.text().startsWith('Pasar al suplente'))
    expect(pass(mountCard(afterLiveRow(), BEFORE_DEADLINE))).toBeUndefined()
    const late = mountCard(afterLiveRow(), AFTER_DEADLINE)
    expect(pass(late)?.text()).toBe('Pasar al suplente 1 · Camila Torres')
    expect(pass(mountCard(afterLiveRow('undeliverable'), BEFORE_DEADLINE))).toBeDefined()
    await pass(late)!.trigger('click')
    expect(release).toHaveBeenCalledWith('r1')
  })

  it('keeps a promoted alternate rank: the next one is «suplente 2»', () => {
    const r = afterLiveRow()
    r.winner.isAlternate = true
    r.winner.alternateRank = 1
    r.alternates = r.alternates.slice(1)
    const wrapper = mountCard(r, AFTER_DEADLINE)
    expect(wrapper.text()).toContain('Suplente 1 · Ambato, Tungurahua')
    expect(wrapper.text()).toContain('Salió de suplente 1 en vivo')
    expect(wrapper.text()).toContain('Pasar al suplente 2 · Joel Naranjo')
  })

  it('never offers an alternate during the stream', () => {
    const r = row()
    r.winner.deadlineAt = new Date('2027-01-01T01:10:00Z')
    expect(mountCard(r, AFTER_DEADLINE).text()).not.toContain('Pasar al suplente')
  })
})

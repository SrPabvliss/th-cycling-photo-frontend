import { describe, expect, it, vi } from 'vitest'

import type { IRaffleDetail } from '../types/responses/raffle-detail.response'
import { useRaffleForm } from './use-raffle-form'

const DETAIL: IRaffleDetail = {
  id: 'r1',
  name: 'Sorteo de fin de año 2026',
  scheduledAt: new Date('2027-01-01T01:00:00.000Z'),
  paidFrom: '2026-01-01',
  paidTo: '2026-12-25',
  allEvents: true,
  eventIds: [],
  includeGifted: false,
  ticketMode: 'per_order',
  status: 'ready',
  editable: true,
  deletable: true,
  frozenAt: null,
  closedAt: null,
  listState: 'updating',
  checkedAt: new Date('2026-12-20T14:14:00.000Z'),
  counts: { people: 159, tickets: 207, ticketsToday: 0 },
  ticketsPerPerson: [],
  events: [],
  prizes: [
    {
      id: 'p1',
      position: 1,
      name: 'Bicicleta',
      photoUrl: 'https://cdn.test/a.jpg',
      status: 'to_contact',
      hasWinner: false,
    },
    {
      id: 'p2',
      position: 2,
      name: 'Casco',
      photoUrl: 'https://cdn.test/b.jpg',
      status: 'to_contact',
      hasWinner: false,
    },
    {
      id: 'p3',
      position: 3,
      name: 'Guantes',
      photoUrl: null,
      status: 'to_contact',
      hasWinner: false,
    },
  ],
  rounds: { live: 0, liveVoided: 0, rehearsal: 0 },
  response: { window: 'during_live', minutes: 10, alternatesPerPrize: 0 },
}

describe('useRaffleForm', () => {
  it('starts with the Titan TV year, every event, no gifted orders, one per order, one empty prize', () => {
    const { state, isDirty } = useRaffleForm()
    expect(state).toMatchObject({
      name: '',
      scheduledAt: null,
      paidFrom: '2026-01-01',
      paidTo: '2026-12-25',
      allEvents: true,
      eventIds: [],
      includeGifted: false,
      ticketMode: 'per_order',
    })
    expect(state.prizes).toHaveLength(1)
    expect(state.prizes[0]).toMatchObject({ name: '', photoPreviewUrl: null, uploading: false })
    expect(isDirty.value).toBe(false)
  })

  it('keeps, removes and replaces prize photos in the request', () => {
    const form = useRaffleForm(DETAIL)
    const [kept, removed, replaced] = form.state.prizes
    removed!.photoKey = null
    removed!.photoPreviewUrl = null
    replaced!.photoKey = 'raffles/prizes/new.jpg'

    const { prizes, scheduledAt } = form.toRequest()
    expect(scheduledAt).toBe('2027-01-01T01:00:00.000Z')
    expect(prizes[0]).toEqual({ id: 'p1', name: 'Bicicleta' })
    expect(prizes[0]).not.toHaveProperty('photoKey')
    expect(prizes[1]).toEqual({ id: 'p2', name: 'Casco', photoKey: null })
    expect(prizes[2]).toEqual({ id: 'p3', name: 'Guantes', photoKey: 'raffles/prizes/new.jpg' })
    expect(kept!.photoPreviewUrl).toBe('https://cdn.test/a.jpg')
    expect(form.isDirty.value).toBe(true)
  })

  it('asks for an event when «Elegir eventos» has none', () => {
    const { state, stepErrors } = useRaffleForm()
    state.allEvents = false
    expect(stepErrors.value[2]).toBe('Elige al menos un evento.')
    state.eventIds = ['e1']
    expect(stepErrors.value[2]).toBeNull()
  })

  it('refuses a period that ends before it starts', () => {
    const { state, stepErrors, previewCriteria } = useRaffleForm()
    state.paidTo = '2025-12-31'
    expect(stepErrors.value[2]).toBe('El periodo termina antes de empezar.')
    expect(previewCriteria.value).toBeNull()
  })

  it('waits for the photos still uploading', () => {
    const { state, stepErrors } = useRaffleForm()
    expect(stepErrors.value[3]).toBe('Agrega al menos un premio con nombre.')
    state.prizes[0]!.name = 'Bicicleta'
    state.prizes[0]!.uploading = true
    expect(stepErrors.value[3]).toBe('Espera a que terminen de subir las fotos.')
    state.prizes[0]!.uploading = false
    expect(stepErrors.value[3]).toBeNull()
  })

  it('asks for the name and the date of the live', () => {
    const { state, stepErrors } = useRaffleForm()
    expect(stepErrors.value[1]).toBe('Escribe el nombre del sorteo.')
    state.name = 'Sorteo'
    expect(stepErrors.value[1]).toBe('Elige la fecha y hora del directo.')
    state.scheduledAt = Date.now()
    expect(stepErrors.value[1]).toBeNull()
  })

  it('drops the prizes without a name and adds or removes rows', () => {
    const form = useRaffleForm()
    form.state.prizes[0]!.name = '  Bicicleta '
    form.addPrize()
    expect(form.state.prizes).toHaveLength(2)
    expect(form.toRequest().prizes).toEqual([{ name: 'Bicicleta' }])
    form.removePrize(form.state.prizes[0]!.key)
    expect(form.state.prizes).toHaveLength(1)
  })

  it('sends during_live with 10 minutes and no alternates by default', () => {
    const form = useRaffleForm()
    expect(form.toRequest()).toMatchObject({
      responseWindow: 'during_live',
      responseMinutes: 10,
      alternatesPerPrize: 0,
    })
    expect(form.stepErrors.value[4]).toBeNull()
  })

  it('turns hours or days into minutes after the stream and checks 1 hour to 30 days', () => {
    const form = useRaffleForm()
    form.state.responseWindow = 'after_live'
    expect(form.toRequest()).toMatchObject({
      responseWindow: 'after_live',
      responseMinutes: 2880,
      alternatesPerPrize: 1,
    })
    form.state.afterAmount = 3
    form.state.afterUnit = 'days'
    form.state.alternatesPerPrize = 2
    expect(form.toRequest()).toMatchObject({ responseMinutes: 4320, alternatesPerPrize: 2 })
    form.state.afterAmount = 31
    expect(form.stepErrors.value[4]).toBe('Elige entre 1 hora y 30 días para responder.')
    form.state.afterAmount = null
    expect(form.stepErrors.value[4]).toBe('Elige entre 1 hora y 30 días para responder.')
    form.state.afterAmount = 30
    expect(form.stepErrors.value[4]).toBeNull()
  })

  it('loads the rules of a raffle: three or more whole days as days, the rest as hours', () => {
    const days = useRaffleForm({
      ...DETAIL,
      response: { window: 'after_live', minutes: 4320, alternatesPerPrize: 2 },
    })
    expect(days.state).toMatchObject({
      responseWindow: 'after_live',
      afterAmount: 3,
      afterUnit: 'days',
      alternatesPerPrize: 2,
    })
    expect(days.isDirty.value).toBe(false)
    const hours = useRaffleForm({
      ...DETAIL,
      response: { window: 'after_live', minutes: 2160, alternatesPerPrize: 1 },
    })
    expect(hours.state).toMatchObject({ afterAmount: 36, afterUnit: 'hours' })
    const twoDays = useRaffleForm({
      ...DETAIL,
      response: { window: 'after_live', minutes: 2880, alternatesPerPrize: 1 },
    })
    expect(twoDays.state).toMatchObject({ afterAmount: 48, afterUnit: 'hours' })
    const during = useRaffleForm({
      ...DETAIL,
      response: { window: 'during_live', minutes: 15, alternatesPerPrize: 0 },
    })
    expect(during.state.duringMinutes).toBe(15)
  })

  it('sends the live to the minute, without seconds', () => {
    const form = useRaffleForm()
    form.state.scheduledAt = new Date('2027-01-01T01:00:42.512Z').getTime()
    expect(form.toRequest().scheduledAt).toBe('2027-01-01T01:00:00.000Z')
  })

  it('says a failed photo upload on its prize and puts the old photo back', async () => {
    const form = useRaffleForm(DETAIL)
    const prize = form.state.prizes[0]!
    const file = new File(['x'], 'casco.jpg', { type: 'image/jpeg' })
    URL.createObjectURL = vi.fn(() => 'blob:local')
    URL.revokeObjectURL = vi.fn()
    await form.uploadPrizePhoto(prize.key, file, () => Promise.reject(new Error('network')))
    expect(form.state.prizes[0]).toMatchObject({
      uploading: false,
      photoPreviewUrl: 'https://cdn.test/a.jpg',
      uploadError: 'No se pudo subir la foto. Intenta otra vez.',
    })
    await form.uploadPrizePhoto(prize.key, file, () =>
      Promise.resolve({ key: 'raffles/prizes/ok.jpg' }),
    )
    expect(form.state.prizes[0]).toMatchObject({
      uploadError: null,
      photoKey: 'raffles/prizes/ok.jpg',
    })
  })
})

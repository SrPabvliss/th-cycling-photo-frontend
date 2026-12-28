import { describe, expect, it } from 'vitest'

import {
  followUpLog,
  winnerMailSubject,
  winnerMailto,
  winnerMessage,
  winnerWhatsAppUrl,
} from './winner-contact.utils'

const W = {
  firstName: 'Daniela',
  prizeName: 'Bicicleta',
  raffleName: 'Sorteo de fin de año 2026',
  ticketNumber: 146,
}

describe('winner contact', () => {
  it('writes the exact message of the board', () => {
    expect(winnerMessage(W)).toBe(
      'Hola Daniela, te escribimos de Titan TV. Ganaste Bicicleta en el sorteo «Sorteo de fin de año 2026» con el ticket 146. Escríbenos para coordinar la entrega.',
    )
  })

  it('mailto encodes spaces and ñ', () => {
    const url = winnerMailto('daniela.mora@correo.ec', winnerMailSubject(W), winnerMessage(W))
    expect(url.startsWith('mailto:daniela.mora@correo.ec?subject=')).toBe(true)
    expect(url).toContain(
      'Ganaste%20Bicicleta%20en%20el%20sorteo%20%C2%ABSorteo%20de%20fin%20de%20a%C3%B1o%202026%C2%BB',
    )
    expect(url).toContain('&body=Hola%20Daniela')
    expect(url).not.toContain(' ')
    expect(url).not.toContain('ñ')
  })

  it('WhatsApp URL strips non-digits from the phone', () => {
    const url = winnerWhatsAppUrl('+593 98 765-4321', 'Hola Daniela')
    expect(url).toBe('https://wa.me/593987654321?text=Hola%20Daniela')
  })

  it('log starts with the win and lists notes oldest first with the status label', () => {
    const log = followUpLog({ wonAt: new Date('2027-01-01T01:14:00Z') }, [
      {
        text: 'Retira en Ambato',
        isStatusChange: false,
        createdAt: new Date('2027-01-02T15:05:00Z'),
      },
      { text: 'contacted', isStatusChange: true, createdAt: new Date('2027-01-01T01:31:00Z') },
    ])
    expect(log).toEqual([
      { when: '31 dic 2026, 20:14', what: 'Ganó en vivo' },
      { when: '31 dic 2026, 20:31', what: 'Estado: Contactado' },
      { when: '2 ene 2027, 10:05', what: 'Retira en Ambato' },
    ])
  })

  it('log of an alternate holder and of a prize spun again during the stream', () => {
    expect(
      followUpLog(
        { wonAt: new Date('2027-01-01T01:16:00Z'), isAlternate: true, alternateRank: 2 },
        [],
      )[0],
    ).toEqual({ when: '31 dic 2026, 20:16', what: 'Salió de suplente 2 en vivo' })
    const log = followUpLog(
      { wonAt: new Date('2027-01-01T01:30:00Z') },
      [{ text: 'to_contact', isStatusChange: true, createdAt: new Date('2027-01-01T01:25:00Z') }],
      [{ firstName: 'andrés', lastName: 'salazar', releasedAt: new Date('2027-01-01T01:24:00Z') }],
    )
    expect(log.map((e) => e.what)).toEqual([
      'Ganó en vivo',
      'Andrés S. no respondió · se sorteó de nuevo',
      'Estado: Por contactar',
    ])
  })
})

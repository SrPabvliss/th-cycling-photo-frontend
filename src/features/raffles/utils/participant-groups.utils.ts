import type { TicketMode } from '../types/raffle-enums'

export interface IParticipantGroup {
  label: string
  minTickets?: number
  maxTickets?: number
  people: number
}

type GroupBounds = Omit<IParticipantGroup, 'people'>

const GROUPS_BY_MODE: Record<TicketMode, GroupBounds[]> = {
  per_person: [],
  per_order: [
    { label: '1 ticket', minTickets: 1, maxTickets: 1 },
    { label: '2 tickets', minTickets: 2, maxTickets: 2 },
    { label: '3 o más', minTickets: 3 },
  ],
  per_photo: [
    { label: '1 a 4 tickets', minTickets: 1, maxTickets: 4 },
    { label: '5 a 9 tickets', minTickets: 5, maxTickets: 9 },
    { label: '10 o más', minTickets: 10 },
  ],
}

function inGroup(tickets: number, group: GroupBounds): boolean {
  return (
    (group.minTickets === undefined || tickets >= group.minTickets) &&
    (group.maxTickets === undefined || tickets <= group.maxTickets)
  )
}

/** The chips of Participantes: everybody first, then the mode's groups that have people. */
export function participantGroups(
  mode: TicketMode,
  perPerson: { tickets: number; people: number }[],
): IParticipantGroup[] {
  const total = perPerson.reduce((sum, row) => sum + row.people, 0)
  const groups = GROUPS_BY_MODE[mode]
    .map((group) => ({
      ...group,
      people: perPerson
        .filter((row) => inGroup(row.tickets, group))
        .reduce((sum, row) => sum + row.people, 0),
    }))
    .filter((group) => group.people > 0)
  return [{ label: 'Todas las personas', people: total }, ...groups]
}

import type {
  PrizeStatus,
  RaffleStatus,
  RoundKind,
  TicketMode,
  VoidReason,
} from '../types/raffle-enums'

export const TICKET_MODES: TicketMode[] = ['per_person', 'per_order', 'per_photo']

export const TICKET_MODE_LABEL: Record<TicketMode, string> = {
  per_person: 'Uno por persona',
  per_order: 'Uno por pedido',
  per_photo: 'Uno por foto',
}

/** The record says how the winning photo is picked: the second step of every spin. */
export const WINNING_PHOTO_RULE: Record<TicketMode, string> = {
  per_person: 'Se elige al azar entre las fotos de todos los pedidos de la persona que salió.',
  per_order: 'Se elige al azar entre las fotos del pedido que salió.',
  per_photo: 'Es la foto del ticket que salió.',
}

export const TICKET_MODE_SUMMARY: Record<TicketMode, string> = {
  per_person: 'uno por persona',
  per_order: 'uno por pedido',
  per_photo: 'uno por foto',
}

const KEEPS_PLAYING =
  'Quien gana sigue en la ruleta con sus otros tickets y puede ganar otro premio.'

export const RULE_LINE: Record<TicketMode, string> = {
  per_person: 'Cada persona gana como máximo un premio.',
  per_order: KEEPS_PLAYING,
  per_photo: KEEPS_PLAYING,
}

export const RAFFLE_STATUS_LABEL: Record<RaffleStatus, string> = {
  ready: 'Listo',
  in_progress: 'En curso',
  closed: 'Cerrado',
}

export const PRIZE_STATUS_LABEL: Record<PrizeStatus, string> = {
  to_contact: 'Por contactar',
  contacted: 'Contactado',
  confirmed: 'Confirmado',
  delivered: 'Entregado',
  undeliverable: 'No se pudo entregar',
}

export const VOID_REASON_LABEL: Record<VoidReason, string> = {
  accidental: 'Se giró sin querer',
  not_eligible: 'No cumple las bases',
  other: 'Otro motivo',
}

export const KIND_LABEL: Record<RoundKind, string> = {
  elimination: 'Eliminación',
  prize: 'Por el premio',
  alternate: 'Suplente',
}

export const KIND_STAGE_LABEL: Record<RoundKind, string> = {
  elimination: 'Vuelta de eliminación',
  prize: 'Vuelta por el premio',
  alternate: 'Vuelta de suplente',
}

/** Board NR-CrearB: the minutes offered while the stream runs. */
export const DURING_LIVE_MINUTES = [5, 10, 15, 30] as const
export const ALTERNATES_CHOICES = [1, 2] as const

export const LIVE_ERROR_FALLBACK = 'No se pudo completar. Intenta otra vez.'

/** Keyed by the backend error key (`messageKey`). */
export const LIVE_ERROR_COPY: Record<string, string> = {
  'raffle.result_pending': 'Primero sigue o anula la vuelta en pantalla.',
  'raffle.mode_mismatch': 'La pantalla cambió de modo. Ya la actualizamos.',
  'raffle.prize_has_winner': 'Este premio ya tiene ganador.',
  'raffle.pool_empty': 'No quedan tickets en la ruleta.',
  'raffle.closed': 'El sorteo está cerrado.',
  'raffle.invalid_response_rules': 'Revisa el tiempo para responder y los suplentes.',
  'raffle.response_time_running': 'Todavía corre el tiempo para responder.',
  'raffle.alternates_full': 'Este premio ya tiene todos sus suplentes.',
  'raffle.no_alternates': 'Este sorteo no usa suplentes.',
  'raffle.not_holder': 'Esa persona ya no tiene el premio.',
  'raffle.already_responded': 'Ya respondió.',
  'raffle.round_released': 'Esa vuelta ya se pasó a otra persona.',
  'raffle.prize_without_winner': 'Este premio todavía no tiene ganador.',
}

/** Step errors of the create and edit form. */
export const RAFFLE_FORM_ERROR = {
  NAME: 'Escribe el nombre del sorteo.',
  SCHEDULED_AT: 'Elige la fecha y hora del directo.',
  PERIOD: 'El periodo termina antes de empezar.',
  EVENTS: 'Elige al menos un evento.',
  PRIZES: 'Agrega al menos un premio con nombre.',
  UPLOADING: 'Espera a que terminen de subir las fotos.',
  RESPONSE_TIME: 'Elige entre 1 hora y 30 días para responder.',
} as const

export const PRIZE_PHOTO_UPLOAD_ERROR = 'No se pudo subir la foto. Intenta otra vez.'

export const RAFFLE_FROZEN_COPY = 'El sorteo ya empezó en vivo; ya no se puede cambiar.'

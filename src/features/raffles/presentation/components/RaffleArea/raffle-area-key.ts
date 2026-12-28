import type { InjectionKey, Ref } from 'vue'

/** The element of the raffle area: pieces that place themselves (info boxes) read it. */
export const RAFFLE_AREA_EL: InjectionKey<Ref<HTMLElement | null>> = Symbol('raffle-area-el')

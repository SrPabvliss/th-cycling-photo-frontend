<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import helmetUrl from '@/assets/brand/helmet-dark.svg'

import type { RoundMode } from '../../../types/raffle-enums'

const props = defineProps<{
  raffleName: string
  backTo: string
  /** The mode stored in the stage: the first answer starts on it. */
  initialMode: RoundMode
  closed: boolean
  starting: boolean
  error: string | null
  /** A control page of this raffle sent its heartbeat in the last 12 s. */
  remoteConnected: boolean
}>()

const emit = defineEmits<{ start: [mode: RoundMode] }>()

/** «¿Cómo lo vas a manejar?»: false = everything here, true = from another device. */
const remote = defineModel<boolean>('remote', { required: true })

const MODES: { value: RoundMode; label: string }[] = [
  { value: 'rehearsal', label: 'Sí, primero ensayo' },
  { value: 'live', label: 'No, directo en vivo' },
]

const mode = ref<RoundMode>(props.initialMode)
watch(
  () => props.initialMode,
  (value) => {
    mode.value = value
  },
)

const modeNote = computed(() =>
  mode.value === 'rehearsal'
    ? 'Los giros de ensayo no cuentan. Cuando quieras pasas a en vivo desde Opciones y la pantalla se limpia.'
    : 'Los giros cuentan desde el primero. Con el primer giro en vivo la lista queda fija.',
)
const waitingControl = computed(() => remote.value && !props.remoteConnected)
const goLabel = computed(() => {
  if (remote.value)
    return props.remoteConnected ? 'Abrir la pantalla del directo' : 'Primero conecta el control'
  return mode.value === 'rehearsal' ? 'Empezar el ensayo' : 'Empezar el directo'
})
</script>

<template>
  <div class="live-setup">
    <header class="live-setup__head">
      <RouterLink :to="backTo" class="live-setup__back" aria-label="Volver al sorteo">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </RouterLink>
      <img :src="helmetUrl" alt="" class="live-setup__logo" />
      <span class="live-setup__name">{{ raffleName }}</span>
    </header>
    <main class="live-setup__body">
      <div v-if="closed" class="live-setup__card">
        <h1 class="live-setup__title">Este sorteo está cerrado.</h1>
        <RouterLink :to="backTo" class="live-setup__go live-setup__go--link"
          >Volver al sorteo</RouterLink
        >
      </div>
      <div v-else class="live-setup__card">
        <div class="live-setup__intro">
          <h1 class="live-setup__title">Antes de empezar</h1>
          <span class="live-setup__muted"
            >Dos preguntas y sales al directo. Puedes cambiarlas después.</span
          >
        </div>
        <div class="live-setup__q">
          <span class="live-setup__qh" id="live-setup-mode">¿Empiezas con giros de ensayo?</span>
          <div class="live-setup__seg" role="radiogroup" aria-labelledby="live-setup-mode">
            <button
              v-for="m in MODES"
              :key="m.value"
              type="button"
              role="radio"
              class="live-setup__seg-btn"
              :aria-checked="mode === m.value"
              @click="mode = m.value"
            >
              {{ m.label }}
            </button>
          </div>
          <span class="live-setup__muted live-setup__note">{{ modeNote }}</span>
        </div>
        <div class="live-setup__q">
          <span class="live-setup__qh" id="live-setup-how">¿Cómo lo vas a manejar?</span>
          <div class="live-setup__opts" role="radiogroup" aria-labelledby="live-setup-how">
            <button
              type="button"
              role="radio"
              class="live-setup__opt"
              :aria-checked="!remote"
              @click="remote = false"
            >
              <svg
                class="live-setup__opt-icon"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect x="7" y="2.5" width="10" height="19" rx="2" />
                <path d="M11 18.5h2" />
              </svg>
              <span class="live-setup__opt-text">
                <b>Todo en este dispositivo</b>
                <span
                  >La ruleta y tus botones en la misma pantalla. Sirve para compartir la pantalla
                  del celular en TikTok o la de la computadora.</span
                >
              </span>
            </button>
            <button
              type="button"
              role="radio"
              class="live-setup__opt"
              :aria-checked="remote"
              @click="remote = true"
            >
              <svg
                class="live-setup__opt-icon"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4" width="14" height="10" rx="1.5" />
                <path d="M6 18h6M9 14v4" />
                <rect x="17.5" y="9" width="5" height="10" rx="1.2" />
              </svg>
              <span class="live-setup__opt-text">
                <b>Con otro dispositivo de control</b>
                <span
                  >Esta pantalla queda limpia para el público y manejas desde otro dispositivo, por
                  ejemplo tu celular.</span
                >
              </span>
            </button>
          </div>
        </div>
        <div v-if="remote" class="live-setup__pair">
          <b class="live-setup__pair-title">Conecta el control</b>
          <span class="live-setup__muted">
            En el otro dispositivo entra al admin con tu misma cuenta, abre este sorteo y toca
            «Control».
          </span>
          <span v-if="waitingControl" class="live-setup__pair-state" role="status">
            <span class="live-setup__pair-dot" aria-hidden="true" />Esperando el control…
          </span>
          <span v-else class="live-setup__pair-state live-setup__pair-state--ok" role="status">
            <span class="live-setup__pair-dot" aria-hidden="true" />Control conectado
          </span>
        </div>
        <div class="live-setup__actions">
          <p v-if="error" class="live-setup__error" role="alert">{{ error }}</p>
          <button
            type="button"
            class="live-setup__go"
            :disabled="starting || waitingControl"
            @click="emit('start', mode)"
          >
            {{ goLabel }}
          </button>
          <span v-if="remote" class="live-setup__foot">
            Si el control se desconecta, los botones vuelven a esta pantalla y sigues desde aquí.
          </span>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped src="./live-setup.css" />

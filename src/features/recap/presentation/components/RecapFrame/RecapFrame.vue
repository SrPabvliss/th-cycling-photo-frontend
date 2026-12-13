<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { RECAP_PLAYER_URL } from '../../../recap-destination'
import type { IMyRecap } from '../../../types/responses/my-recap.response'

import './recap-frame.css'

/**
 * The recap, full screen, with one way out. The player is a static page of this same site that
 * holds nobody's data: it says when it is ready and this frame hands it the person's recap, again
 * every time the recap changes (new signed links). Messages from any other origin are ignored.
 */
const props = defineProps<{ recap: IMyRecap | null }>()
const emit = defineEmits<{ close: []; expired: [] }>()

const READY = 'recap-player:ready'
const DATA = 'recap-player:data'
const EXPIRED = 'recap-player:expired'

const page = ref<HTMLIFrameElement | null>(null)
let isPlayerReady = false

function send() {
  const player = page.value?.contentWindow
  if (!player || !isPlayerReady || !props.recap) return
  // A plain copy: a reactive object cannot cross to another window.
  player.postMessage(
    { type: DATA, recap: JSON.parse(JSON.stringify(props.recap)) },
    window.location.origin,
  )
}

function onMessage(event: MessageEvent) {
  if (event.origin !== window.location.origin || event.source !== page.value?.contentWindow) return
  const type = (event.data as { type?: unknown } | null)?.type
  if (type === READY) {
    isPlayerReady = true
    send()
  } else if (type === EXPIRED) {
    emit('expired')
  }
}

watch(() => props.recap, send)

// The page behind must not scroll while the recap is up.
let previousOverflow = ''
onMounted(() => {
  window.addEventListener('message', onMessage)
  previousOverflow = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
})
onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  document.documentElement.style.overflow = previousOverflow
})
</script>

<template>
  <div class="recap-frame" role="dialog" aria-modal="true" aria-label="Tu recap 2026">
    <iframe
      ref="page"
      class="recap-frame__page"
      :src="RECAP_PLAYER_URL"
      title="Tu recap 2026"
      allow="autoplay; web-share; fullscreen"
    />
    <slot />
    <button
      class="recap-frame__close"
      type="button"
      aria-label="Cerrar el recap"
      @click="emit('close')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  </div>
</template>

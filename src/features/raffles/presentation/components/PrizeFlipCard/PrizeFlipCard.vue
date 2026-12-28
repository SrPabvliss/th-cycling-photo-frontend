<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

// The prize card of a result. It turns over by itself and shows the photo that won: an account
// that bought for a whole group has many riders, and the photo says which of them won.
defineProps<{
  prizePhotoUrl: string | null
  prizeName: string
  /** The photo the winning ticket stands for; without it the card never turns. */
  wonPhotoUrl: string | null
  tone: 'won' | 'alternate'
}>()

/** How long the prize stays up before the card turns to the photo. */
const TURN_AFTER_MS = 4000

const turned = ref(false)
/** The card only turns to a photo that loaded: a broken image never replaces the prize. */
const photoReady = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

watch(
  photoReady,
  (ready) => {
    clearTimeout(timer)
    if (!ready) return
    timer = setTimeout(() => {
      turned.value = true
    }, TURN_AFTER_MS)
  },
  { immediate: true },
)
onBeforeUnmount(() => clearTimeout(timer))

function toggle() {
  if (!photoReady.value) return
  clearTimeout(timer)
  turned.value = !turned.value
}
</script>

<template>
  <component
    :is="wonPhotoUrl ? 'button' : 'div'"
    class="prize-flip"
    :type="wonPhotoUrl ? 'button' : undefined"
    :data-tone="tone"
    :data-turned="turned"
    :data-can-turn="photoReady"
    :aria-label="
      wonPhotoUrl ? (turned ? 'Ver la foto del premio' : 'Ver la foto ganadora') : undefined
    "
    @click="toggle"
  >
    <span class="prize-flip__inner">
      <span class="prize-flip__face">
        <img v-if="prizePhotoUrl" :src="prizePhotoUrl" :alt="prizeName" class="prize-flip__photo" />
        <span v-else class="prize-flip__photo prize-flip__photo--empty">Foto del premio</span>
      </span>
      <span v-if="wonPhotoUrl" class="prize-flip__face prize-flip__face--back">
        <img
          :src="wonPhotoUrl"
          alt="Foto ganadora"
          class="prize-flip__photo prize-flip__photo--won"
          @load="photoReady = true"
          @error="photoReady = false"
        />
        <span class="prize-flip__tag">Foto ganadora</span>
      </span>
    </span>
  </component>
</template>

<style scoped src="./prize-flip-card.css" />

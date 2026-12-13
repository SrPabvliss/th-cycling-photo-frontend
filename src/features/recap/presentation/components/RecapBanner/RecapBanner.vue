<script setup lang="ts">
import { computed } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { storeToRefs } from 'pinia'

import { useSessionStore } from '@/core/auth/stores/session.store'
import { RECAP_2026_PATH, SIGN_IN_FOR_RECAP_LOCATION } from '../../../recap-destination'
import narrowArt from './art/banner-narrow.svg?raw'
import wideArt from './art/banner-wide.svg?raw'
import helmet from './art/helmet.svg?raw'

// Entry to the 2026 recap on the home page. Same shapes as a house ad: 2:1 below 768 px, 5:1 from
// there. The drawing is decoration; the one link covers the whole piece (recap-art.css).
const isWide = useMediaQuery('(min-width: 768px)')
const { isAuthenticated } = storeToRefs(useSessionStore())

const art = computed(() => (isWide.value ? wideArt : narrowArt))
// A signed-in person goes straight into their recap (closing it leaves them in "Mis recaps"). A
// visitor has no recap to open yet: the same piece asks them to sign in and takes them there.
const lead = computed(() =>
  isAuthenticated.value
    ? 'Revive tu año en menos de un minuto.'
    : 'Ingresa con tu cuenta para ver tu recap.',
)
const action = computed(() =>
  isAuthenticated.value
    ? { label: 'Ver mi recap', to: RECAP_2026_PATH }
    : { label: 'Ingresar', to: SIGN_IN_FOR_RECAP_LOCATION },
)
</script>

<template>
  <section
    class="recap-art recap-call"
    :class="isWide ? 'recap-call--wide' : 'recap-call--narrow'"
    aria-labelledby="recap-call-title"
  >
    <!-- eslint-disable-next-line vue/no-v-html -- our own drawing, bundled with the app -->
    <div class="recap-art__picture" aria-hidden="true" v-html="art" />
    <div class="recap-call__words">
      <p class="recap-art__eyebrow recap-call__eyebrow">
        <!-- eslint-disable-next-line vue/no-v-html -- our own drawing, bundled with the app -->
        <span class="recap-call__helmet" aria-hidden="true" v-html="helmet" />
        Titan TV Recap 2026
      </p>
      <h2 id="recap-call-title" class="recap-art__title recap-call__title">
        Tu 2026 ya está listo
      </h2>
      <p class="recap-call__lead">{{ lead }}</p>
      <RouterLink class="recap-art__action recap-call__action" :to="action.to">
        {{ action.label }}
      </RouterLink>
    </div>
  </section>
</template>

<style scoped src="../recap-art.css" />
<style scoped src="./recap-banner.css" />

<script setup lang="ts">
import { computed } from 'vue'
import { useMediaQuery } from '@vueuse/core'

import { RECAP_2026_PATH } from '../../../recap-destination'
import narrowArt from './art/strip-narrow.svg?raw'
import wideArt from './art/strip-wide.svg?raw'

// The 2026 recap inside "Mis recaps": one strip with its name and the way in.
const isWide = useMediaQuery('(min-width: 768px)')
const art = computed(() => (isWide.value ? wideArt : narrowArt))
</script>

<template>
  <article
    class="recap-art recap-strip"
    :class="isWide ? 'recap-strip--wide' : 'recap-strip--narrow'"
    aria-labelledby="recap-strip-title"
  >
    <!-- eslint-disable-next-line vue/no-v-html -- our own drawing, bundled with the app -->
    <div class="recap-art__picture" aria-hidden="true" v-html="art" />
    <div class="recap-strip__words">
      <div class="recap-strip__name">
        <span class="recap-art__eyebrow recap-strip__eyebrow">Titan TV Recap</span>
        <h2 id="recap-strip-title" class="recap-art__title recap-strip__title">Tu recap 2026</h2>
      </div>
      <RouterLink class="recap-art__action recap-strip__action" :to="RECAP_2026_PATH">
        Ver mi recap
      </RouterLink>
    </div>
  </article>
</template>

<style scoped src="../recap-art.css" />
<style scoped src="./recap-strip.css" />

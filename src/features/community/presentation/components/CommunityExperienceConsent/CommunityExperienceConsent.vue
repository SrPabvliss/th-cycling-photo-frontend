<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

import headerUrl from '@/assets/community/consent-header.webp'
import headerWideUrl from '@/assets/community/consent-header-wide.webp'
import communityUrl from '@/assets/community/benefit-community.svg'
import memoriesUrl from '@/assets/community/benefit-memories.svg'
import rafflesUrl from '@/assets/community/benefit-raffles.svg'
import { LEGAL_PATHS } from '@/features/legal/routes'
import { useSetCommunityExperience } from '@/features/account/composables/mutations/use-set-community-experience'

import './community-experience-consent.css'

/**
 * The whole-screen invitation to the community experience permission: one yes for personalised
 * memories (the recap), raffles and Titan TV's own analysis. Whatever opens it (the recap, a
 * raffle) names what the person came for in the title and the button; the rest never changes.
 */
withDefaults(defineProps<{ title?: string; acceptLabel?: string }>(), {
  title: 'Vivamos más carreras juntos',
  acceptLabel: 'Aceptar',
})
const emit = defineEmits<{ accepted: []; later: [] }>()

const BENEFITS = [
  { icon: memoriesUrl, name: 'Recuerdos', text: 'Tu recap del año y más, hechos solo para ti.' },
  {
    icon: rafflesUrl,
    name: 'Sorteos y premios',
    text: 'Para riders de todas las provincias, edades y categorías.',
  },
  {
    icon: communityUrl,
    name: 'Comunidad',
    text: 'Nos conocemos mejor y seguimos creciendo juntos.',
  },
]

// Without silent: a failure says so in a toast and the screen stays, to try again.
const setCommunityExperience = useSetCommunityExperience()

async function accept() {
  if (setCommunityExperience.isPending.value) return
  try {
    await setCommunityExperience.mutateAsync(true)
    emit('accepted')
  } catch {
    // The toast says it; the screen stays.
  }
}

// The page behind must not scroll while the screen is up.
let previousOverflow = ''
onMounted(() => {
  previousOverflow = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
})
onBeforeUnmount(() => {
  document.documentElement.style.overflow = previousOverflow
})
</script>

<template>
  <div
    class="community-consent"
    role="dialog"
    aria-modal="true"
    aria-labelledby="community-consent-title"
  >
    <div class="community-consent__card">
      <!-- The wide drawing is the banner of a desktop window and of a short phone screen. -->
      <picture class="community-consent__art">
        <source
          :srcset="headerWideUrl"
          media="(min-width: 900px), (max-width: 599px) and (max-height: 600px)"
        />
        <img :src="headerUrl" alt="" />
      </picture>
      <div class="community-consent__sheet">
        <h1 id="community-consent-title" class="community-consent__title">{{ title }}</h1>
        <p class="community-consent__text">
          En Titan TV te acompañamos en cada bajada, y queremos darte mucho más que fotos. Súmate y
          disfruta todo lo que estamos preparando para ti.
        </p>
        <ul class="community-consent__benefits">
          <li v-for="benefit in BENEFITS" :key="benefit.name" class="community-consent__benefit">
            <img :src="benefit.icon" alt="" width="44" height="44" />
            <span>
              <strong>{{ benefit.name }}</strong>
              {{ benefit.text }}
            </span>
          </li>
        </ul>
        <button
          class="community-consent__accept"
          type="button"
          data-test="community-consent-accept"
          :disabled="setCommunityExperience.isPending.value"
          :aria-busy="setCommunityExperience.isPending.value"
          @click="accept"
        >
          {{ acceptLabel }}
        </button>
        <button
          class="community-consent__later"
          type="button"
          data-test="community-consent-later"
          :disabled="setCommunityExperience.isPending.value"
          @click="emit('later')"
        >
          Ahora no
        </button>
        <p class="community-consent__small">
          Para esto usamos los datos de tu perfil (como tu edad, género y provincia), tus carreras y
          tus fotos. No es para enviarte ofertas ni publicidad, y no los compartimos con nadie.
          Puedes cambiarlo cuando quieras en tu perfil.
          <RouterLink :to="`${LEGAL_PATHS.PRIVACY}#experiencia`" target="_blank">
            Política de privacidad
          </RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>

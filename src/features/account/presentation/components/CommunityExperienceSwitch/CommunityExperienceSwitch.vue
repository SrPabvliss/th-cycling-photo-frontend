<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { LEGAL_PATHS } from '@/features/legal/routes'
import { NSwitch, useMessage } from 'naive-ui'

import { useSessionStore } from '@/core/auth/stores/session.store'
import { useFormProblem } from '@/shared/composables/use-form-problem'
import FormAlert from '@/shared/components/form/FormAlert/FormAlert.vue'
import { generalProblem } from '@/shared/utils/form-problem'
import { useSetCommunityExperience } from '../../../composables/mutations/use-set-community-experience'

const session = useSessionStore()
const message = useMessage()
const setCommunityExperience = useSetCommunityExperience({ silent: true })
const problem = useFormProblem()

const stored = computed(() => session.currentUser?.communityExperience ?? false)
// The switch is the consent of the session. What was saved shows at once, even if reading the
// session again fails.
const enabled = ref(stored.value)
watch(stored, (value) => {
  enabled.value = value
})

async function toggle(next: boolean) {
  if (setCommunityExperience.isPending.value) return
  problem.value = null
  try {
    await setCommunityExperience.mutateAsync(next)
    enabled.value = next
    message.success(
      next
        ? 'Activamos recuerdos, sorteos y comunidad.'
        : 'Desactivamos recuerdos, sorteos y comunidad.',
    )
  } catch (error) {
    problem.value = generalProblem(error)
  }
}
</script>

<template>
  <div class="community-experience">
    <div class="community-experience__row">
      <div class="community-experience__words">
        <span id="community-experience-label" class="community-experience__label">
          Recuerdos, sorteos y comunidad
        </span>
        <span id="community-experience-help" class="community-experience__help">
          Tu recap del año, sorteos y más, con los datos de tu perfil, tus carreras y tus fotos. Lo
          desactivas cuando quieras.
          <RouterLink :to="`${LEGAL_PATHS.PRIVACY}#experiencia`" target="_blank">
            Cómo usamos tus datos
          </RouterLink>
        </span>
      </div>
      <NSwitch
        data-test="community-experience-switch"
        aria-labelledby="community-experience-label"
        aria-describedby="community-experience-help"
        :value="enabled"
        :loading="setCommunityExperience.isPending.value"
        :disabled="setCommunityExperience.isPending.value"
        @update:value="toggle"
      />
    </div>

    <FormAlert
      v-if="problem"
      :tone="problem.tone ?? 'bad'"
      :title="problem.title"
      :text="problem.text"
    />
  </div>
</template>

<style scoped>
.community-experience__help a {
  color: var(--tt-primary);
}

.community-experience {
  display: flex;
  flex-direction: column;
  gap: var(--tt-space-3);
  font-family: var(--tt-font-sans);
}

.community-experience__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--tt-space-4);
}

.community-experience__words {
  display: flex;
  flex-direction: column;
  gap: calc(var(--tt-space-1) / 2);
}

.community-experience__label {
  color: var(--tt-ink);
  font-size: var(--tt-type-title-size);
  line-height: var(--tt-type-title-line);
  font-weight: var(--tt-type-title-weight);
}

.community-experience__help {
  color: var(--tt-ink-muted);
  font-size: var(--tt-type-body-s-size);
  line-height: var(--tt-type-body-s-line);
}
</style>

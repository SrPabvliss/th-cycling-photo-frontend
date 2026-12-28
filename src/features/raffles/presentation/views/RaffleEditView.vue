<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NButton } from 'naive-ui'
import { isAxiosError } from 'axios'

import { LoadBoundary, TtSkeleton } from '@/shared/components/loading'

import { useDeleteRaffle } from '../../composables/mutations/use-delete-raffle'
import { useUpdateRaffle } from '../../composables/mutations/use-update-raffle'
import { useUploadPrizePhoto } from '../../composables/mutations/use-upload-prize-photo'
import { useRaffleDetailQuery } from '../../composables/queries/use-raffle-detail'
import { useRafflePreviewQuery } from '../../composables/queries/use-raffle-preview'
import { useRaffleForm, type RaffleFormStep } from '../../composables/use-raffle-form'
import { LIVE_ERROR_COPY, RAFFLE_FORM_ERROR, RAFFLE_FROZEN_COPY } from '../../constants/raffle-copy'
import { RAFFLE_PATHS, type RaffleEditSection } from '../../routes'
import RaffleArea from '../components/RaffleArea/RaffleArea.vue'
import RaffleDataFields from '../components/RaffleDataFields/RaffleDataFields.vue'
import RaffleParticipationFields from '../components/RaffleParticipationFields/RaffleParticipationFields.vue'
import RafflePrizesFields from '../components/RafflePrizesFields/RafflePrizesFields.vue'
import RaffleResponseFields from '../components/RaffleResponseFields/RaffleResponseFields.vue'
import RaffleSectionRail from '../components/RaffleSectionRail/RaffleSectionRail.vue'
import type { IRaffleRailSection } from '../components/RaffleSectionRail/raffle-section-rail.types'

const SECTIONS: IRaffleRailSection<RaffleEditSection>[] = [
  { id: 'datos', label: 'Datos del sorteo', short: 'Datos' },
  { id: 'participan', label: 'Quién participa', short: 'Participan' },
  { id: 'premios', label: 'Premios', short: 'Premios' },
  { id: 'respuesta', label: 'Si no responde', short: 'Respuesta' },
]

const STEP_OF: Record<RaffleEditSection, RaffleFormStep> = {
  datos: 1,
  participan: 2,
  premios: 3,
  respuesta: 4,
}
const SECTION_OF: Record<RaffleFormStep, RaffleEditSection> = {
  1: 'datos',
  2: 'participan',
  3: 'premios',
  4: 'respuesta',
}
const FORM_STEPS: RaffleFormStep[] = [1, 2, 3, 4]
/** Sections whose error sits under its field; the others say it above the buttons. */
const INLINE_ERROR_SECTIONS = new Set<RaffleEditSection>(['datos', 'respuesta'])

const SAVED_MS = 2400
const SAVE_FALLBACK = 'No se pudo guardar. Intenta otra vez.'

const route = useRoute()
const router = useRouter()

const id = computed(() => String(route.params.id ?? ''))
const { data: detail, status, error, isFetching, refetch } = useRaffleDetailQuery(id)

const section = computed<RaffleEditSection>({
  get: () => (route.params.section as RaffleEditSection) ?? 'datos',
  set: (next) => {
    shownError.value = null
    void router.replace(RAFFLE_PATHS.edit(id.value, next))
  },
})

const form = useRaffleForm()
const loadedFor = ref<string | null>(null)
const frozenOnSave = ref(false)

// Load the form once per raffle; leave for the detail when the raffle can no longer change.
watch(
  detail,
  (value) => {
    if (!value) return
    if (!value.editable && !frozenOnSave.value) {
      void router.replace(RAFFLE_PATHS.detail(value.id))
      return
    }
    if (loadedFor.value !== value.id) {
      form.load(value)
      loadedFor.value = value.id
    }
  },
  { immediate: true },
)

const { data: preview } = useRafflePreviewQuery(form.previewCriteria)
const { mutateAsync: uploadPhoto } = useUploadPrizePhoto()
const { mutateAsync: updateRaffle, isPending: saving } = useUpdateRaffle(id)
const { mutateAsync: deleteRaffle, isPending: deleting } = useDeleteRaffle()

const shownError = ref<string | null>(null)
const saved = ref(false)
let savedTimer: ReturnType<typeof setTimeout> | undefined

onBeforeUnmount(() => clearTimeout(savedTimer))

function messageKeyOf(err: unknown): string | undefined {
  return isAxiosError(err)
    ? (err.response?.data as { error?: { messageKey?: string } } | undefined)?.error?.messageKey
    : undefined
}

function messageOf(err: unknown): string {
  const key = messageKeyOf(err)
  if (key && LIVE_ERROR_COPY[key]) return LIVE_ERROR_COPY[key]
  const message = isAxiosError(err)
    ? (err.response?.data as { error?: { message?: string } } | undefined)?.error?.message
    : undefined
  return message || SAVE_FALLBACK
}

async function save(): Promise<void> {
  saved.value = false
  const failing = FORM_STEPS.find((n) => form.stepErrors.value[n])
  if (failing) {
    section.value = SECTION_OF[failing]
    shownError.value = form.stepErrors.value[failing]
    return
  }
  shownError.value = null
  try {
    await updateRaffle(form.toRequest())
  } catch (err) {
    if (messageKeyOf(err) === 'raffle.frozen') {
      frozenOnSave.value = true
      shownError.value = RAFFLE_FROZEN_COPY
      void refetch()
    } else {
      shownError.value = messageOf(err)
    }
    return
  }
  // New prizes got their ids: start again from what the server keeps.
  const fresh = await refetch()
  if (fresh.data) form.load(fresh.data)
  saved.value = true
  clearTimeout(savedTimer)
  savedTimer = setTimeout(() => (saved.value = false), SAVED_MS)
}

const sectionError = computed(() => form.stepErrors.value[STEP_OF[section.value]])

/** A form error of a section with fields under it; a server error stays above the buttons. */
const isFormError = (text: string | null) =>
  !!text && (Object.values(RAFFLE_FORM_ERROR) as string[]).includes(text)

// A form error goes away as soon as what it said is fixed; a save error stays until the next save.
watch(sectionError, (value) => {
  if (frozenOnSave.value || !isFormError(shownError.value)) return
  if (value !== shownError.value) shownError.value = null
})

const inlineError = computed(() =>
  INLINE_ERROR_SECTIONS.has(section.value) && isFormError(shownError.value)
    ? shownError.value
    : null,
)
const footError = computed(() => (inlineError.value ? null : shownError.value))

const confirmingDelete = ref(false)

async function remove(): Promise<void> {
  if (!detail.value) return
  await deleteRaffle(detail.value.id)
  await router.replace(RAFFLE_PATHS.list())
}

function pickPhoto(prizeKey: string, file: File): void {
  void form.uploadPrizePhoto(prizeKey, file, uploadPhoto)
}
</script>

<template>
  <RaffleArea>
    <div class="raffle-page">
      <LoadBoundary
        :status="status"
        :error="error"
        :refreshing="isFetching && !loadedFor"
        stacked
        what="el sorteo"
        @retry="refetch()"
      >
        <template #skeleton>
          <div class="raffle-edit__skeleton">
            <TtSkeleton height="34px" width="280px" radius="text" />
            <TtSkeleton height="420px" radius="l" />
          </div>
        </template>

        <div v-if="detail && loadedFor" class="raffle-edit">
          <RouterLink :to="RAFFLE_PATHS.detail(detail.id)" class="raffle-back">
            ‹ {{ detail.name }}
          </RouterLink>
          <div class="raffle-edit__titles">
            <h1 class="raffle-edit__title">Editar sorteo</h1>
            <p class="raffle-edit__subtitle">Puedes cambiarlo hasta el primer giro en vivo.</p>
          </div>

          <div class="raffle-edit__layout">
            <RaffleSectionRail v-model="section" :sections="SECTIONS" />

            <div class="raffle-card raffle-edit__card">
              <template v-if="section === 'datos'">
                <RaffleDataFields :form="form" :heading-level="2" :error="inlineError" />
                <div v-if="detail.deletable" class="raffle-edit__danger">
                  <template v-if="!confirmingDelete">
                    <NButton type="error" ghost @click="confirmingDelete = true">
                      Borrar sorteo
                    </NButton>
                  </template>
                  <div v-else class="raffle-edit__confirm" role="alertdialog">
                    <p class="raffle-edit__confirm-text">
                      ¿Borrar el sorteo «{{ detail.name }}»? No se puede deshacer.
                    </p>
                    <div class="raffle-edit__confirm-actions">
                      <NButton
                        type="error"
                        :loading="deleting"
                        :disabled="deleting"
                        @click="remove"
                      >
                        Sí, borrar
                      </NButton>
                      <NButton :disabled="deleting" @click="confirmingDelete = false">
                        Volver
                      </NButton>
                    </div>
                  </div>
                </div>
              </template>
              <RaffleParticipationFields
                v-else-if="section === 'participan'"
                :form="form"
                :preview="preview"
                :heading-level="2"
              />
              <RafflePrizesFields
                v-else-if="section === 'premios'"
                :form="form"
                :heading-level="2"
                @pick-photo="pickPhoto"
              />
              <RaffleResponseFields v-else :form="form" :heading-level="2" :error="inlineError" />

              <p v-if="footError" class="raffle-error" role="alert">{{ footError }}</p>

              <div class="raffle-edit__foot">
                <span v-if="saved" class="raffle-ok raffle-edit__saved" role="status">
                  Cambios guardados
                </span>
                <NButton @click="router.push(RAFFLE_PATHS.detail(detail.id))">Cancelar</NButton>
                <NButton
                  type="primary"
                  :loading="saving"
                  :disabled="saving || frozenOnSave"
                  @click="save"
                >
                  Guardar cambios
                </NButton>
              </div>
            </div>
          </div>
        </div>
      </LoadBoundary>
    </div>
  </RaffleArea>
</template>

<style scoped src="../styles/raffle-page.css" />
<style scoped src="./raffle-edit-view.css" />

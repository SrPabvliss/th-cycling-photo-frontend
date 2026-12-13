<script setup lang="ts">
import { computed, ref } from 'vue'
import { NButton, NIcon } from 'naive-ui'
import {
  ArchiveOutline,
  BanOutline,
  CloudUploadOutline,
  EyeOffOutline,
  SnowOutline,
} from '@vicons/ionicons5'

import { formatDate } from '@/shared/utils/date.utils'
import { isEventPublished } from '@/shared/utils/event-visibility.utils'
import ArchivedInfoModal from '../../../components/ArchivedInfoModal/ArchivedInfoModal.vue'
import FrozenInfoModal from '../../../components/FrozenInfoModal/FrozenInfoModal.vue'
import type { IEventDetail } from '../../../../types/responses/event-detail.response'
import { formatNumber } from '@/shared/utils/format.utils'

const props = defineProps<{ event: IEventDetail; canPublish: boolean }>()

const emit = defineEmits<{ 'upload-cover': []; publish: [] }>()

const isFrozenInfoOpen = ref(false)
const isArchivedInfoOpen = ref(false)

const isDraft = computed(() => props.event.status !== 'archived' && !isEventPublished(props.event))

const hasCover = computed(() => props.event.coverImageSlug !== null)

const isQuotaExhausted = computed(
  () =>
    props.event.status === 'active' &&
    props.event.photoQuota !== null &&
    props.event.photosUploaded >= props.event.photoQuota,
)

const deletedPhotos = computed(() =>
  Math.max(0, props.event.photosUploaded - props.event.photoCount),
)

const hasAny = computed(
  () =>
    isDraft.value ||
    props.event.isFrozen ||
    props.event.status === 'archived' ||
    isQuotaExhausted.value,
)
</script>

<template>
  <div v-if="hasAny" class="alerts" data-test="alerts">
    <div v-if="isDraft" class="alert alert--blue" data-test="alert-draft">
      <NIcon :component="EyeOffOutline" :size="17" />
      <div class="alert__text">
        <b>Este evento está en borrador.</b>
        <span v-if="hasCover">
          Solo lo ve tu equipo. Cuando esté listo, publícalo para que aparezca en la galería y se
          puedan comprar sus fotos.
        </span>
        <span v-else>Solo lo ve tu equipo. Para publicarlo falta la portada.</span>
      </div>
      <template v-if="canPublish">
        <NButton
          v-if="!hasCover && !event.isFrozen"
          type="primary"
          size="small"
          data-test="alert-upload-cover"
          @click="emit('upload-cover')"
        >
          <template #icon><NIcon :component="CloudUploadOutline" /></template>
          Subir portada
        </NButton>
        <NButton
          type="primary"
          size="small"
          :disabled="!hasCover"
          data-test="alert-publish"
          @click="emit('publish')"
        >
          Publicar evento
        </NButton>
      </template>
    </div>

    <div v-if="event.isFrozen" class="alert alert--blue" data-test="alert-frozen">
      <NIcon :component="SnowOutline" :size="17" />
      <div class="alert__text">
        <b>
          <template v-if="event.frozenAt">
            Congelado el {{ formatDate(event.frozenAt) }}.
          </template>
          <template v-else>Congelado.</template>
          <button
            type="button"
            class="alert__link"
            data-test="alert-frozen-info"
            @click="isFrozenInfoOpen = true"
          >
            ¿Qué significa?
          </button>
        </b>
        <span>La venta sigue abierta; lo que se detiene es el trabajo sobre las fotos.</span>
      </div>
    </div>

    <div v-if="event.status === 'archived'" class="alert alert--red" data-test="alert-archived">
      <NIcon :component="ArchiveOutline" :size="17" />
      <div class="alert__text">
        <b>
          Archivado.
          <button
            type="button"
            class="alert__link"
            data-test="alert-archived-info"
            @click="isArchivedInfoOpen = true"
          >
            ¿Qué significa?
          </button>
        </b>
        <span>Nada se borró y se puede restaurar cuando quieras.</span>
      </div>
    </div>

    <div v-if="isQuotaExhausted" class="alert alert--amber" data-test="alert-quota">
      <NIcon :component="BanOutline" :size="17" />
      <div class="alert__text">
        <b>
          Cupo de fotos agotado: {{ formatNumber(event.photosUploaded) }} de
          {{ formatNumber(event.photoQuota ?? 0) }} consumidas.
        </b>
        <span>
          No se pueden subir más fotos. Borrar fotos no devuelve cupo<template
            v-if="deletedPhotos > 0"
          >
            — de hecho ya hay {{ formatNumber(deletedPhotos) }} borradas que siguen
            contando</template
          >.
        </span>
      </div>
    </div>

    <FrozenInfoModal v-model:show="isFrozenInfoOpen" />
    <ArchivedInfoModal v-model:show="isArchivedInfoOpen" />
  </div>
</template>

<style scoped src="./event-alerts.css" />

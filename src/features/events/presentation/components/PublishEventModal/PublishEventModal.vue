<script setup lang="ts">
import { computed } from 'vue'
import { isAxiosError } from 'axios'
import { NButton, NModal } from 'naive-ui'

import { usePublishEvent } from '../../../composables/mutations/use-publish-event'
import { formatNumber } from '@/shared/utils/format.utils'

const props = defineProps<{ show: boolean; event: { id: string; photoCount: number } }>()

const emit = defineEmits<{ 'update:show': [value: boolean]; done: [] }>()

const photosText = computed(() => {
  if (props.event.photoCount === 0) {
    return 'Todavía no tiene fotos. Las que subas saldrán a la venta con los precios y métodos de cobro del evento.'
  }
  if (props.event.photoCount === 1) {
    return 'La foto subida sale a la venta con los precios y métodos de cobro del evento.'
  }
  return `Las ${formatNumber(props.event.photoCount)} fotos subidas salen a la venta con los precios y métodos de cobro del evento.`
})

const { mutateAsync: publishEvent, isPending } = usePublishEvent(props.event.id)

async function confirm() {
  try {
    await publishEvent()
  } catch (error) {
    // Someone else already did it: the screen refreshes behind, so there is nothing left to confirm.
    if (
      isAxiosError(error) &&
      error.response?.data?.error?.messageKey === 'event.already_published'
    ) {
      emit('update:show', false)
    }
    return
  }
  emit('done')
  emit('update:show', false)
}
</script>

<template>
  <NModal
    :show="show"
    preset="card"
    title="Publicar el evento"
    style="width: 480px"
    @update:show="(v: boolean) => emit('update:show', v)"
  >
    <div class="pem-body">
      <div class="pem-row" data-test="publish-row">
        <b>Aparece en la galería.</b>
        <span>Cualquier persona puede verlo y buscar sus fotos.</span>
      </div>
      <div class="pem-row" data-test="publish-row">
        <b>Sus fotos se pueden comprar.</b>
        <span>{{ photosText }}</span>
      </div>
      <div class="pem-row" data-test="publish-row">
        <b>Se puede volver a borrador.</b>
        <span>Si algo no está bien, lo ocultas de nuevo cuando quieras.</span>
      </div>
    </div>

    <template #footer>
      <div class="pem-footer">
        <NButton @click="emit('update:show', false)">Cancelar</NButton>
        <NButton type="primary" :loading="isPending" data-test="publish-confirm" @click="confirm">
          Publicar
        </NButton>
      </div>
    </template>
  </NModal>
</template>

<style scoped src="./publish-event-modal.css" />

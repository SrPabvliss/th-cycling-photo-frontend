<script setup lang="ts">
import { isAxiosError } from 'axios'
import { NButton, NModal } from 'naive-ui'

import { useUnpublishEvent } from '../../../../composables/mutations/use-unpublish-event'

const props = defineProps<{ show: boolean; event: { id: string } }>()

const emit = defineEmits<{ 'update:show': [value: boolean]; done: [] }>()

const { mutateAsync: unpublishEvent, isPending } = useUnpublishEvent(props.event.id)

async function confirm() {
  try {
    await unpublishEvent()
  } catch (error) {
    // Someone else already did it: the screen refreshes behind, so there is nothing left to confirm.
    if (isAxiosError(error) && error.response?.data?.error?.messageKey === 'event.not_published') {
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
    title="Volver a borrador"
    style="width: 480px"
    @update:show="(v: boolean) => emit('update:show', v)"
  >
    <div class="uem-body">
      <div class="uem-row" data-test="unpublish-row">
        <b>Sale de la galería.</b>
        <span
          >Deja de verse y no se pueden comprar sus fotos. El enlace público deja de abrir.</span
        >
      </div>
      <div class="uem-row" data-test="unpublish-row">
        <b>Los pedidos ya hechos siguen su curso.</b>
        <span>Se cobran y se entregan igual.</span>
      </div>
      <div class="uem-row" data-test="unpublish-row">
        <b>Los carritos se revisan cuando el cliente vuelve.</b>
        <span>
          Si entra a su carrito mientras el evento sigue en borrador, se le retiran esas fotos con
          un aviso. Si lo publicas antes, no pierde nada.
        </span>
      </div>
      <div class="uem-row" data-test="unpublish-row">
        <b>No se borra nada.</b>
        <span>Tu equipo puede seguir trabajando y publicarlo de nuevo.</span>
      </div>
    </div>

    <template #footer>
      <div class="uem-footer">
        <NButton @click="emit('update:show', false)">Cancelar</NButton>
        <NButton type="primary" :loading="isPending" data-test="unpublish-confirm" @click="confirm">
          Volver a borrador
        </NButton>
      </div>
    </template>
  </NModal>
</template>

<style scoped src="./unpublish-event-modal.css" />

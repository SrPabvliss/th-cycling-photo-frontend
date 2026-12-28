<script setup lang="ts">
import { NButton, NInput } from 'naive-ui'

import type { RaffleForm } from '../../../composables/use-raffle-form'

const props = withDefaults(
  defineProps<{
    form: RaffleForm
    headingLevel?: 1 | 2
  }>(),
  { headingLevel: 1 },
)

const emit = defineEmits<{
  pickPhoto: [prizeKey: string, file: File]
}>()

const state = props.form.state

const ACCEPT = 'image/jpeg,image/png,image/webp'

function onFile(prizeKey: string, event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) emit('pickPhoto', prizeKey, file)
}
</script>

<template>
  <div class="rf-section raffle-prizes-fields">
    <div class="rf-head">
      <component :is="`h${headingLevel}`" class="rf-title">Premios</component>
      <p class="rf-subtitle">
        Se sortean en este orden. La foto es la que se ve en la pantalla del directo.
      </p>
    </div>
    <template v-for="(prize, index) in state.prizes" :key="prize.key">
      <div class="raffle-prizes-fields__row" :data-error="!!prize.uploadError">
        <span class="raffle-prizes-fields__number">{{ index + 1 }}</span>
        <span class="raffle-prizes-fields__photo" :data-uploading="prize.uploading">
          <label class="raffle-prizes-fields__pick">
            <img
              v-if="prize.photoPreviewUrl"
              :src="prize.photoPreviewUrl"
              :alt="`Foto del premio ${index + 1}`"
              class="raffle-prizes-fields__img"
            />
            <span v-else>Subir foto</span>
            <input
              type="file"
              :accept="ACCEPT"
              class="raffle-prizes-fields__file"
              :aria-label="`Subir foto del premio ${index + 1}`"
              :disabled="prize.uploading"
              @change="onFile(prize.key, $event)"
            />
          </label>
          <button
            v-if="prize.photoPreviewUrl && !prize.uploading"
            type="button"
            class="raffle-prizes-fields__clear"
            :aria-label="`Quitar foto del premio ${index + 1}`"
            @click="form.clearPrizePhoto(prize.key)"
          >
            ×
          </button>
        </span>
        <NInput
          v-model:value="prize.name"
          placeholder="Nombre del premio"
          :maxlength="120"
          :input-props="{ 'aria-label': `Nombre del premio ${index + 1}` }"
          class="raffle-prizes-fields__name"
        />
        <button
          type="button"
          class="raffle-prizes-fields__remove"
          :aria-label="`Quitar premio ${index + 1}`"
          :disabled="state.prizes.length === 1"
          @click="form.removePrize(prize.key)"
        >
          ×
        </button>
      </div>
      <p v-if="prize.uploadError" class="rf-error raffle-prizes-fields__error" role="alert">
        Foto del premio {{ index + 1 }}: {{ prize.uploadError }}
      </p>
    </template>
    <NButton dashed block class="raffle-prizes-fields__add" @click="form.addPrize()">
      Agregar premio
    </NButton>
  </div>
</template>

<style scoped src="../../styles/raffle-fields.css" />
<style scoped src="./raffle-prizes-fields.css" />

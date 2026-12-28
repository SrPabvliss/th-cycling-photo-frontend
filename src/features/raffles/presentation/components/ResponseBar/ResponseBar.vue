<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Share of the time still left, from 1 down to 0. */
    left: number
    size?: 's' | 'm'
  }>(),
  { size: 'm' },
)

const width = computed(() => `${Math.round(Math.min(1, Math.max(0, props.left)) * 1000) / 10}%`)
</script>

<template>
  <span class="response-bar" :data-size="size" aria-hidden="true">
    <i class="response-bar__fill" :style="{ width }" />
  </span>
</template>

<style scoped src="./response-bar.css" />

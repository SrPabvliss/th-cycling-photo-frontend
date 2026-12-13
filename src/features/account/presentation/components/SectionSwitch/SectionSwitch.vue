<script setup lang="ts">
// Two or three sections of one screen, one open at a time: a pill with the open one raised.
const props = defineProps<{
  /** What the group is, for screen readers. */
  label: string
  options: readonly { value: string; label: string }[]
  modelValue: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

// Arrow keys move between sections, as in any tab list; only the open one takes Tab.
function onKeydown(event: KeyboardEvent) {
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (!step) return
  event.preventDefault()
  const index = props.options.findIndex((option) => option.value === props.modelValue)
  const next = props.options[(index + step + props.options.length) % props.options.length]
  if (!next) return
  emit('update:modelValue', next.value)
  const tabs = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="tab"]')
  tabs[props.options.indexOf(next)]?.focus()
}
</script>

<template>
  <div class="section-switch" role="tablist" :aria-label="label" @keydown="onKeydown">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="tab"
      class="section-switch__option"
      :class="{ 'section-switch__option--on': option.value === modelValue }"
      :aria-selected="option.value === modelValue"
      :tabindex="option.value === modelValue ? 0 : -1"
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped src="./section-switch.css" />

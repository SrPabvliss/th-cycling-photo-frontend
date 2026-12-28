<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { onClickOutside, onKeyStroke, useEventListener } from '@vueuse/core'

const props = withDefaults(
  defineProps<{
    /** What the «i» explains, read by screen readers: «Cómo se numeran los tickets». */
    label: string
    /** Which side of the button the box opens towards on wide screens. */
    align?: 'start' | 'end'
  }>(),
  { align: 'start' },
)

// An inline box, not a teleported popover: it stays inside the raffle area and its tokens.
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const box = ref<HTMLElement | null>(null)
const left = ref(0)

const EDGE = 12

// The box always hangs from the «i»: it opens towards `align` and slides sideways only as far as the screen edge asks.
function place() {
  if (!root.value || !box.value) return
  const anchor = root.value.getBoundingClientRect()
  const width = box.value.offsetWidth
  const wanted = props.align === 'end' ? anchor.right + EDGE - width : anchor.left - EDGE
  const max = document.documentElement.clientWidth - EDGE - width
  left.value = Math.max(EDGE, Math.min(wanted, max)) - anchor.left
}

watch(open, async (isOpen) => {
  if (!isOpen) return
  await nextTick()
  place()
})
useEventListener(window, 'resize', () => {
  if (open.value) place()
})

onClickOutside(root, () => {
  open.value = false
})
onKeyStroke('Escape', () => {
  open.value = false
})
</script>

<template>
  <span ref="root" class="info-toggle">
    <button
      type="button"
      class="info-toggle__button"
      :aria-label="label"
      :aria-expanded="open"
      @click="open = !open"
    >
      i
    </button>
    <span v-if="open" ref="box" class="info-toggle__box" :style="{ left: `${left}px` }" role="note">
      <slot />
    </span>
  </span>
</template>

<style scoped src="./info-toggle.css" />

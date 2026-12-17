<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue'

// A password control that can be read: the input and a button that shows or hides what was
// typed. It goes in the slot of a FormField and takes what a plain input would take there (id,
// `aria-describedby`, `aria-invalid`, `autocomplete`, value and listeners): all of it lands on
// the input. FormField styles the inputs of its own slot, and this one is a level deeper, so the
// look of a field is repeated here.
defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
const isShown = ref(false)
const controls = computed(() => (typeof attrs.id === 'string' ? attrs.id : undefined))
</script>

<template>
  <div class="password-input">
    <input
      v-bind="$attrs"
      class="password-input__control"
      :type="isShown ? 'text' : 'password'"
      autocapitalize="none"
      spellcheck="false"
    />
    <!-- The pointer does not take the focus out of the input: the buyer keeps typing where they were. -->
    <button
      type="button"
      class="password-input__toggle"
      data-test="password-toggle"
      :aria-label="isShown ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      :aria-controls="controls"
      @mousedown.prevent
      @click="isShown = !isShown"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <template v-if="isShown">
          <path d="M4 4l16 16M10 6.2A9.5 9.5 0 0 1 12 6c5.5 0 9 6 9 6a16 16 0 0 1-2.6 3.3" />
          <path
            d="M6.2 7.8A16 16 0 0 0 3 12s3.5 6 9 6a9 9 0 0 0 3.8-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"
          />
        </template>
        <template v-else>
          <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" />
          <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
        </template>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.password-input {
  position: relative;
  inline-size: 100%;
  min-inline-size: 0;
}

/* The same field FormField draws for the inputs of its slot. */
.password-input__control {
  inline-size: 100%;
  min-inline-size: 0;
  block-size: var(--tt-control-l);
  padding-block: 0;
  padding-inline: var(--tt-space-3) var(--tt-control-m);
  border: thin solid var(--tt-line-field, var(--tt-line));
  border-radius: var(--tt-radius-m);
  background: var(--tt-surface-raised);
  color: var(--tt-ink);
  font-family: inherit;
  font-size: var(--tt-type-title-size);
  outline: none;
}

.password-input__control:focus {
  border-color: var(--tt-primary);
  box-shadow: 0 0 0 var(--tt-space-1) var(--tt-primary-soft);
}

.password-input__control[aria-invalid='true'] {
  border-color: var(--tt-danger-ink);
}

/* A failed send puts the focus on the first field in error: it must still read as one. */
.password-input__control[aria-invalid='true']:focus {
  border-color: var(--tt-danger-ink);
  box-shadow: 0 0 0 var(--tt-space-1) var(--tt-danger-soft);
}

/* The browser's own eye would be a second one next to ours. */
.password-input__control::-ms-reveal {
  display: none;
}

.password-input__toggle {
  position: absolute;
  inset-block: 0;
  inset-inline-end: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  inline-size: var(--tt-control-m);
  padding: 0;
  border: 0;
  border-radius: var(--tt-radius-m);
  background: none;
  color: var(--tt-ink-muted);
  cursor: pointer;
}

.password-input__toggle:hover {
  color: var(--tt-ink);
}

.password-input__toggle:focus-visible {
  outline: medium solid var(--tt-primary);
  outline-offset: calc(var(--tt-space-1) / -2);
}

.password-input__toggle svg {
  inline-size: var(--tt-icon-l);
  block-size: var(--tt-icon-l);
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>

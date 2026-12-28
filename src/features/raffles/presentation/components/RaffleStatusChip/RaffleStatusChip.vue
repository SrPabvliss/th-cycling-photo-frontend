<script setup lang="ts">
import { RAFFLE_STATUS_LABEL } from '../../../constants/raffle-copy'
import type { RaffleStatus } from '../../../types/raffle-enums'

defineProps<{
  status: RaffleStatus
  size?: 'm' | 's'
}>()
</script>

<template>
  <span class="raffle-status-chip" :data-status="status" :data-size="size ?? 'm'">
    {{ RAFFLE_STATUS_LABEL[status] }}
  </span>
</template>

<style scoped src="./raffle-status-chip.css" />

<script setup lang="ts">
import type { IRaffleDetailPrizeItem } from '../../../types/responses/raffle-detail.response'

defineProps<{
  prizes: IRaffleDetailPrizeItem[]
}>()
</script>

<template>
  <div class="raffle-prizes-tab">
    <div v-for="prize in prizes" :key="prize.id" class="raffle-prizes-tab__card">
      <div class="raffle-prizes-tab__photo">
        <img
          v-if="prize.photoUrl"
          :src="prize.photoUrl"
          :alt="prize.name"
          class="raffle-prizes-tab__img"
          loading="lazy"
        />
        <span v-else>Foto del premio</span>
        <span class="raffle-prizes-tab__number">{{ prize.position }}</span>
      </div>
      <span class="raffle-prizes-tab__name">{{ prize.name }}</span>
    </div>
    <p class="raffle-prizes-tab__note">Se sortean en este orden.</p>
  </div>
</template>

<style scoped src="./raffle-prizes-tab.css" />

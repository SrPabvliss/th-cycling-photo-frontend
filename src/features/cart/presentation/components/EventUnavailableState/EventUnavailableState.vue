<script setup lang="ts">
import { useRouter } from 'vue-router'
import { NButton } from 'naive-ui'

import { ROUTE_PATHS } from '@/core/navigation/route-paths'
import { EmptyState } from '@/shared/components/empty-state'
import { useCartStore } from '@/shared/stores/cart.store'
import { checkoutProblemText } from '@/shared/utils/checkout-error'

// The whole screen when the event stopped being available before an order was created: its photos
// left the cart, and the buyer is led to the events or back to the cart.
const router = useRouter()
const cartStore = useCartStore()
const text = checkoutProblemText('event-unavailable')

function backToCart() {
  cartStore.setDrawerOpen(true)
  void router.push(ROUTE_PATHS.PUBLIC_GALLERY)
}
</script>

<template>
  <EmptyState
    problem
    illustration="enlaceRoto"
    :title="text.title"
    :text="text.text"
    :heading-level="1"
  >
    <template #actions>
      <RouterLink v-slot="{ href, navigate }" :to="ROUTE_PATHS.PUBLIC_GALLERY" custom>
        <NButton tag="a" :href="href" type="primary" size="large" block @click="navigate">
          Ver eventos
        </NButton>
      </RouterLink>
      <NButton text class="tt-hit-area" type="primary" size="large" @click="backToCart">
        Volver al carrito
      </NButton>
    </template>
  </EmptyState>
</template>

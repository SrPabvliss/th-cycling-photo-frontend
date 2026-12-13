<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMediaQuery } from '@vueuse/core'
import { NButton } from 'naive-ui'

import { useSessionStore } from '@/core/auth/stores/session.store'
import { ROUTE_NAMES } from '@/core/navigation/route-names'
import { checkoutPath, ROUTE_PATHS } from '@/core/navigation/route-paths'
import { useBillingSelection } from '@/features/account/composables/use-billing-selection'
import HouseSpot from '@/features/house-spots/presentation/components/HouseSpot/HouseSpot.vue'
import BillingAccountForm from '@/features/account/presentation/components/BillingAccountForm/BillingAccountForm.vue'
import BillingAccountPicker from '@/features/account/presentation/components/BillingAccountPicker/BillingAccountPicker.vue'
import BillingCard from '@/features/account/presentation/components/BillingCard/BillingCard.vue'
import { useCartRemovalNotices, useCartState } from '@/shared/cart'
import BillingSheet from '@/shared/components/BillingSheet/BillingSheet.vue'
import { EmptyState } from '@/shared/components/empty-state'
import { LoadBoundary, TtSkeleton } from '@/shared/components/loading'
import SessionExpiredNotice from '@/shared/components/SessionExpiredNotice/SessionExpiredNotice.vue'
import { paymentOptionsProblem } from '@/shared/composables/payment-options-problem'
import { useEventPaymentOptionsQuery } from '@/shared/composables/use-event-payment-options'
import { quotePhotos } from '@/shared/pricing/quote'
import { formatMoney } from '@/shared/pricing/tier-cards'
import { usePricingTiersQuery } from '@/shared/pricing/use-pricing-tiers'
import { checkoutProblemText } from '@/shared/utils/checkout-error'
import { useCheckoutDraftStore } from '../../stores/checkout-draft.store'
import { usePlaceOrder } from '../../composables/use-place-order'
import CheckoutProblemAlert from '@/shared/components/CheckoutProblemAlert/CheckoutProblemAlert.vue'
import FormAlert from '@/shared/components/form/FormAlert/FormAlert.vue'
import EventUnavailableState from '../components/EventUnavailableState/EventUnavailableState.vue'
import CheckoutSummary from '../components/CheckoutSummary/CheckoutSummary.vue'

const SKELETON_THUMBS = 3

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const eventId = computed(() => route.params.eventId as string)
const isSignedIn = computed(() => session.isAuthenticated)
// The house strip: under the summary from 768 px, under the buttons on a phone; not for a guest.
const SPOT_SEED = 31
const isWide = useMediaQuery('(min-width: 768px)')

// --- The order: the photos of this event in the cart ---
const cart = useCartState()
const group = computed(
  () => cart.groups.value.find((each) => each.eventId === eventId.value) ?? null,
)
const count = computed(() => group.value?.photos.length ?? 0)
// Photos of an earlier order cannot be ordered again: they are marked, to take them out first.
const boughtCount = computed(
  () => group.value?.photos.filter((photo) => photo.alreadyPurchased).length ?? 0,
)
const boughtText = checkoutProblemText('already-purchased')
const galleryPath = computed(() =>
  group.value
    ? `${ROUTE_PATHS.PUBLIC_GALLERY}/${group.value.eventSlug}`
    : ROUTE_PATHS.PUBLIC_GALLERY,
)

const { data: pricing } = usePricingTiersQuery()
const totalLabel = computed(() => {
  const quote = pricing.value ? quotePhotos(pricing.value.tiers, count.value) : null
  return quote && pricing.value ? ` · ${formatMoney(quote.total, pricing.value.currency)}` : ''
})

// --- Billing and how the event is paid ---
const {
  isBillingLoaded,
  billingProblem,
  billingProblemCopy,
  isBillingRetrying,
  retryBilling,
  billingAccounts,
  needsInvoiceConsent,
  selectedBillingAccountId,
  invoiceConsentChecked,
  billingSheet,
  pickProblem,
  billingPrefill,
  isBillingReady,
  isSettingDefault,
  handleBillingSaved,
  handleBillingChosen,
  refreshBilling,
} = useBillingSelection(() => isSignedIn.value)

const {
  data: paymentOptions,
  status: optionsStatus,
  error: optionsError,
  isFetching: isOptionsFetching,
  refetch: refetchOptions,
} = useEventPaymentOptionsQuery(eventId, isSignedIn)
const takesCards = computed(() => paymentOptions.value?.cardAvailable === true)
// Without the ways to pay nothing is confirmed: the screen says so and offers to read them again.
const optionsProblem = computed(() =>
  paymentOptionsProblem(optionsStatus.value, !!paymentOptions.value, optionsError.value),
)
const confirmLabel = computed(() => {
  if (!paymentOptions.value) return 'Continuar'
  return takesCards.value ? 'Continuar al pago' : 'Confirmar pedido'
})

// --- Placing the order ---
const { place, isPlacing, problem, reset: resetPlaceOrder } = usePlaceOrder()

// --- The event stopped being available ---
// Either the server refused the order for it, or the buyer arrives with no photos of the event and
// a notice that they were taken out. Closing the notice (below) must not undo the screen, so once
// it is shown for this event it stays.
const { notices, isSettled: noticesSettled, dismiss } = useCartRemovalNotices()
// With the session expired the screen shows that instead: the notice stays for when it can be seen.
const hasEventUnavailable = computed(
  () =>
    !session.expired &&
    (problem.value === 'event-unavailable' ||
      (cart.status.value === 'success' &&
        !group.value &&
        notices.value.some((notice) => notice.eventId === eventId.value))),
)
// No photos for this event yet may only mean the notices have not answered: keep loading.
const boundaryStatus = computed(() =>
  cart.status.value === 'success' && !group.value && !noticesSettled.value
    ? 'pending'
    : cart.status.value,
)
const unavailableFor = ref<string | null>(null)
const showsEventUnavailable = computed(
  () => unavailableFor.value === eventId.value && !session.expired,
)

// The views are not keyed by route: going from one event's checkout to another's must not carry
// the first one's unavailable screen or refusal over.
watch(eventId, () => {
  unavailableFor.value = null
  resetPlaceOrder()
})

watch(
  hasEventUnavailable,
  (unavailable) => {
    if (!unavailable || unavailableFor.value === eventId.value) return
    unavailableFor.value = eventId.value
    // The buyer was told: the notice is done, and the cart is read again without those photos.
    void dismiss(eventId.value)
    void cart.refetch()
  },
  { immediate: true },
)

// The server answered from data this screen no longer agrees with: read it again.
watch(
  problem,
  (current) => {
    if (current === 'cart-missing' || current === 'already-purchased') void cart.refetch()
    if (current === 'consent' || current === 'billing') void refreshBilling()
  },
  { immediate: true },
)

const canContinue = computed(
  () =>
    isBillingReady.value && !!paymentOptions.value && boughtCount.value === 0 && !isPlacing.value,
)
// The server's refusal of a bought photo is said by the marks of the cart read again, once.
const shownProblem = computed(() =>
  problem.value === 'already-purchased' && boughtCount.value > 0 ? null : problem.value,
)

// The draft lives while the buyer moves between this screen and the method screen of the event.
const drafts = useCheckoutDraftStore()
const draftEventId = route.params.eventId as string
onBeforeUnmount(() => {
  if (router.currentRoute.value.path !== `${checkoutPath(draftEventId)}/method`) {
    drafts.forget(draftEventId)
  }
})

async function confirm() {
  if (!canContinue.value || !selectedBillingAccountId.value) return

  if (takesCards.value) {
    // The method screen creates the order: it gets the billing data chosen here and whether the
    // consent box was ticked, in memory, never in the address.
    drafts.keep(eventId.value, {
      billingAccountId: selectedBillingAccountId.value,
      consentChecked: needsInvoiceConsent.value && invoiceConsentChecked.value,
    })
    router.push(`${checkoutPath(eventId.value)}/method`)
    return
  }

  const orders = await place({
    eventId: eventId.value,
    method: 'transfer',
    billingAccountId: selectedBillingAccountId.value,
    recordConsent: needsInvoiceConsent.value && invoiceConsentChecked.value,
  })
  // Replaced: going back from the received order must not land on a checkout already used.
  if (orders?.[0]) router.replace(`${ROUTE_PATHS.CHECKOUT}/received/${orders[0].orderId}`)
}
</script>

<template>
  <div class="checkout">
    <div v-if="!showsEventUnavailable" class="checkout__title-row">
      <RouterLink class="checkout__back" :to="galleryPath" aria-label="Volver a la galería">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
      </RouterLink>
      <h1 class="checkout__title">Confirmar pedido</h1>
    </div>

    <!-- Before the empty order: its photos were taken out, which is not the same as having none. -->
    <EventUnavailableState v-if="showsEventUnavailable" />

    <!-- The session expired with the order on screen: say so, it is not an order without photos. -->
    <SessionExpiredNotice v-else-if="session.expired" />

    <LoadBoundary
      v-else
      :status="boundaryStatus"
      :empty="!group"
      :refreshing="cart.status.value === 'error' && cart.isFetching.value"
      what="tu carrito"
      :error="cart.error.value"
      stacked
      @retry="cart.refetch()"
    >
      <template #skeleton>
        <div class="checkout__skeleton">
          <TtSkeleton width="60%" height="var(--tt-space-5)" radius="text" />
          <div class="checkout__skeleton-thumbs">
            <TtSkeleton
              v-for="n in SKELETON_THUMBS"
              :key="n"
              class="checkout__skeleton-thumb"
              height="auto"
              radius="m"
            />
          </div>
          <TtSkeleton height="var(--tt-control-m)" radius="m" />
        </div>
      </template>

      <template #empty>
        <EmptyState
          illustration="carritoVacio"
          title="No hay fotos en este pedido"
          text="Vuelve a la galería y agrega las fotos que quieras."
        >
          <template #actions>
            <RouterLink v-slot="{ href, navigate }" :to="ROUTE_PATHS.PUBLIC_GALLERY" custom>
              <NButton tag="a" :href="href" type="primary" size="large" block @click="navigate">
                Volver a la galería
              </NButton>
            </RouterLink>
          </template>
        </EmptyState>
      </template>

      <div v-if="group" class="checkout__columns">
        <section class="checkout__main">
          <div class="checkout__event">
            <h2 class="checkout__event-name">{{ group.eventName }}</h2>
          </div>
          <CheckoutSummary :group="group" />
          <HouseSpot v-if="isSignedIn && isWide" format="D" :seed="SPOT_SEED" />
        </section>

        <aside class="checkout__side">
          <div v-if="!isSignedIn" class="checkout__notice" role="status">
            <strong>Inicia sesión para comprar</strong>
            <p>
              Tus {{ count }}
              {{ count === 1 ? 'foto se queda guardada' : 'fotos se quedan guardadas' }} en el
              carrito.
            </p>
          </div>

          <FormAlert
            v-else-if="billingProblem"
            data-test="billing-problem"
            tone="warn"
            :title="billingProblemCopy.title"
            :text="billingProblemCopy.text"
            :retrying="isBillingRetrying"
            @retry="retryBilling()"
          />

          <BillingCard
            v-else
            v-model:consented="invoiceConsentChecked"
            :accounts="billingAccounts"
            :selected-id="selectedBillingAccountId"
            :needs-consent="needsInvoiceConsent && billingAccounts.length > 0"
            @add="billingSheet = 'form'"
            @change="billingSheet = 'picker'"
          />

          <FormAlert
            v-if="isSignedIn && optionsProblem"
            data-test="payment-options-problem"
            tone="warn"
            :title="optionsProblem.title"
            :text="optionsProblem.text"
            :retrying="isOptionsFetching"
            @retry="refetchOptions()"
          />

          <FormAlert
            v-if="boughtCount > 0"
            data-test="already-bought"
            tone="bad"
            :title="boughtText.title"
            :text="boughtText.text"
          >
            <template #actions>
              <RouterLink :to="{ name: ROUTE_NAMES.ACCOUNT_ORDERS }">Ir a Mis fotos</RouterLink>
            </template>
          </FormAlert>

          <CheckoutProblemAlert
            v-if="shownProblem"
            :problem="shownProblem"
            :gallery-path="galleryPath"
          />

          <div class="checkout__actions">
            <RouterLink
              v-if="!isSignedIn"
              v-slot="{ href, navigate }"
              :to="{ path: ROUTE_PATHS.LOGIN, query: { redirect: checkoutPath(eventId) } }"
              custom
            >
              <NButton tag="a" :href="href" type="primary" size="large" block @click="navigate">
                Iniciar sesión para continuar
              </NButton>
            </RouterLink>

            <template v-else>
              <NButton
                type="primary"
                size="large"
                block
                data-test="checkout-confirm"
                :loading="isPlacing"
                :disabled="!canContinue"
                :aria-busy="isPlacing ? 'true' : undefined"
                @click="confirm"
              >
                {{ confirmLabel }}{{ totalLabel }}
              </NButton>
              <p v-if="isBillingLoaded && !selectedBillingAccountId" class="checkout__hint">
                Agrega tus datos de facturación para confirmar.
              </p>
              <p v-else-if="paymentOptions && !takesCards" class="checkout__hint">
                Este evento se paga por transferencia. Al confirmar, te escribimos por WhatsApp con
                el total y los datos para pagar.
              </p>
            </template>

            <RouterLink class="checkout__link" :to="ROUTE_PATHS.PUBLIC_GALLERY">
              Seguir explorando
            </RouterLink>
          </div>
          <HouseSpot v-if="isSignedIn && !isWide" format="D" :seed="SPOT_SEED" />
        </aside>
      </div>
    </LoadBoundary>

    <BillingSheet
      v-if="billingSheet"
      :title="billingSheet === 'form' ? 'Datos de facturación' : '¿A nombre de quién?'"
      @close="billingSheet = null"
    >
      <BillingAccountForm
        v-if="billingSheet === 'form'"
        :needs-consent="needsInvoiceConsent"
        :prefill="billingPrefill"
        @saved="handleBillingSaved"
        @cancel="billingSheet = null"
      />
      <BillingAccountPicker
        v-else
        :accounts="billingAccounts"
        :selected-id="selectedBillingAccountId"
        :is-saving="isSettingDefault"
        :problem="pickProblem"
        @choose="handleBillingChosen"
        @add="billingSheet = 'form'"
      />
    </BillingSheet>
  </div>
</template>

<style scoped src="./checkout-view.css" />

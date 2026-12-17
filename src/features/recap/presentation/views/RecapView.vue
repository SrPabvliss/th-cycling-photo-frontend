<script setup lang="ts">
import type { AxiosError } from 'axios'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { problemKind } from '@/core/http/problem-kind'
import CommunityExperienceConsent from '@/features/community/presentation/components/CommunityExperienceConsent/CommunityExperienceConsent.vue'
import { useMyRecapQuery } from '../../composables/queries/use-my-recap'
import { MY_RECAPS_LOCATION, RECAP_YEAR } from '../../recap-destination'
import RecapFrame from '../components/RecapFrame/RecapFrame.vue'
import RecapFrameState from '../components/RecapFrameState/RecapFrameState.vue'

// The recap at its own address, outside the header and the tab bar. The server decides whether
// this person has one (its feature flag included): the screen only shows what it answers.
const router = useRouter()
const { data, error, status, isFetching, refetch } = useMyRecapQuery(RECAP_YEAR)

const recap = computed(() => data.value ?? null)
/**
 * `consent`: there is a recap, and the server opens it only once this person gives the community
 * experience permission. `missing`: this person has no recap. `failed`: it could not be read.
 */
const state = computed<'loading' | 'ready' | 'consent' | 'missing' | 'failed'>(() => {
  if (recap.value) return 'ready'
  if (status.value === 'pending') return 'loading'
  const answer = (error.value as AxiosError | null)?.response?.status
  if (answer === 403) return 'consent'
  return answer === 404 ? 'missing' : 'failed'
})

const problem = computed(() => problemKind(error.value))

// Closing the recap always ends in "Mis recaps", wherever it was opened from: it is where the recap
// lives, and coming from the home page it is the first time the person sees that it stays there.
// Opened from "Mis recaps" itself, closing goes back to it, so the browser's back button does not find
// the same screen twice.
function close() {
  const myRecaps = router.resolve(MY_RECAPS_LOCATION).fullPath
  if (window.history.state?.back === myRecaps) router.back()
  else void router.replace(MY_RECAPS_LOCATION)
}
</script>

<template>
  <RecapFrame :recap="recap" :data-state="state" @close="close" @expired="refetch()">
    <CommunityExperienceConsent v-if="state === 'consent'" @accepted="refetch()" @later="close" />
    <RecapFrameState
      v-else-if="state !== 'ready'"
      :state="state"
      :problem="problem"
      :retrying="isFetching"
      @retry="refetch()"
      @back="close"
    />
  </RecapFrame>
</template>

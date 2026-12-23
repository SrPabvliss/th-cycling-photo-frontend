import { useMutation } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'
import { CLIENT_MUTATION } from '@/shared/constants/client-mutation'

export function useForgotPasswordMutation() {
  return useMutation({
    ...CLIENT_MUTATION,
    /** `redirect`: where the person was going. The email brings it back, maybe in another browser. */
    mutationFn: async ({ email, redirect }: { email: string; redirect: string | null }) => {
      await httpClient.post(
        API_ROUTES.AUTH.FORGOT_PASSWORD,
        redirect ? { email, redirect } : { email },
        { silent: true },
      )
    },
  })
}

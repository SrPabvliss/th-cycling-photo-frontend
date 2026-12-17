import { useMutation } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'
import { CONSENT_TYPE } from '@/features/auth/constants/consent.constants'
import { CLIENT_MUTATION } from '@/shared/constants/client-mutation'
import { refreshSessionUser } from '../../utils/refresh-session-user'

/**
 * Gives (records the consent) or withdraws (revokes it) the permission to use the person's
 * profile, races and photos for memories, raffles and Titan TV's own analysis, then reads `me`.
 */
export function useSetCommunityExperience(options: { silent?: boolean } = {}) {
  return useMutation({
    ...CLIENT_MUTATION,
    mutationFn: async (accepted: boolean) => {
      const url = accepted ? API_ROUTES.AUTH.CONSENTS : API_ROUTES.AUTH.CONSENTS_REVOKE
      await httpClient.post(
        url,
        { types: [CONSENT_TYPE.COMMUNITY_EXPERIENCE] },
        { silent: options.silent },
      )
    },
    onSuccess: () => refreshSessionUser(),
  })
}

import { useMutation } from '@tanstack/vue-query'

import { API_ROUTES } from '@/core/api/api-routes'
import { httpClient } from '@/core/http/axios-client'
import { b2UploadClient } from '@/core/http/b2-upload-client'

import type { IApiPrizePhotoUpload } from '../../types/responses/prize-photo-upload.response'

/** Presigns a prize photo, puts it straight into storage and answers with its key. */
export function useUploadPrizePhoto() {
  return useMutation({
    mutationFn: async (file: File): Promise<{ key: string }> => {
      const { data: presigned } = await httpClient.post<IApiPrizePhotoUpload>(
        API_ROUTES.RAFFLES.PRIZE_PHOTO_URL,
        { fileName: file.name, contentType: file.type },
        // The form says a failed upload next to the photo.
        { silent: true },
      )

      await b2UploadClient.put(presigned.url, file, {
        headers: { 'Content-Type': file.type },
      })

      return { key: presigned.key }
    },
  })
}

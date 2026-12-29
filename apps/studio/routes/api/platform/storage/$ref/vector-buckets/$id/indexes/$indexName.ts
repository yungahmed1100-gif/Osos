import { createFileRoute } from '@tanstack/react-router'

import { createApiHandlers } from '@/lib/api/apiWrapper'
import { selfHostedOsosAdmin as admin } from '@/lib/api/self-hosted-admin'
import { storageErrorResponse } from '@/lib/api/self-hosted/storage'

export const Route = createFileRoute(
  '/api/platform/storage/$ref/vector-buckets/$id/indexes/$indexName'
)({
  server: {
    handlers: createApiHandlers({
      DELETE: async ({ params }) => {
        const { data, error } = await admin.storage.vectors
          .from(params.id)
          .deleteIndex(params.indexName)

        if (error) return storageErrorResponse(error)
        return Response.json(data)
      },
    }),
  },
})

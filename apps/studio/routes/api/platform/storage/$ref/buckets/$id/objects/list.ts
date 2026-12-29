import { createFileRoute } from '@tanstack/react-router'

import { parseJsonBody } from '@/lib/api/apiHelpers'
import { createApiHandlers } from '@/lib/api/apiWrapper'
import { selfHostedOsosAdmin as admin } from '@/lib/api/self-hosted-admin'
import { getStorageErrorStatus } from '@/lib/api/self-hosted/storage'

type ListOptions = Parameters<ReturnType<typeof admin.storage.from>['list']>[1]

export const Route = createFileRoute('/api/platform/storage/$ref/buckets/$id/objects/list')({
  server: {
    handlers: createApiHandlers({
      POST: async ({ request, params }) => {
        const { path, options } = await parseJsonBody<{ path?: string; options?: ListOptions }>(
          request
        )

        const { data, error } = await admin.storage.from(params.id).list(path, options)
        if (error) {
          return Response.json(
            { error: error.message },
            { status: getStorageErrorStatus(error, 500) }
          )
        }

        return Response.json(data)
      },
    }),
  },
})

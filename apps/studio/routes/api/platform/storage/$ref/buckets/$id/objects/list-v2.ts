import { createFileRoute } from '@tanstack/react-router'

import { parseJsonBody } from '@/lib/api/apiHelpers'
import { createApiHandlers } from '@/lib/api/apiWrapper'
import { selfHostedOsosAdmin as admin } from '@/lib/api/self-hosted-admin'
import { getStorageErrorStatus } from '@/lib/api/self-hosted/storage'

type ListV2Options = Parameters<ReturnType<typeof admin.storage.from>['listV2']>[0]

export const Route = createFileRoute('/api/platform/storage/$ref/buckets/$id/objects/list-v2')({
  server: {
    handlers: createApiHandlers({
      POST: async ({ request, params }) => {
        const body = await parseJsonBody<ListV2Options>(request)

        const { data, error } = await admin.storage.from(params.id).listV2(body)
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

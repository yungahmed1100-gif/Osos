import { useQuery } from '@tanstack/react-query'

import { serviceStatusKeys } from './keys'
import type { StudioError } from '@/lib/errors/studio-errors'
import type { UseCustomQueryOptions } from '@/types'

export type EdgeFunctionServiceStatusVariables = {
  projectRef?: string
}

export async function getEdgeFunctionServiceStatus(signal?: AbortSignal) {
  const healthCheckUrl = process.env.NEXT_PUBLIC_FUNCTIONS_HEALTH_CHECK_URL
  if (!healthCheckUrl) return { healthy: false }

  try {
    const res = await fetch(healthCheckUrl, { method: 'GET', signal })
    const response = await res.json()
    return response as { healthy: boolean }
  } catch (err) {
    return { healthy: false }
  }
}

export type EdgeFunctionServiceStatusData = Awaited<ReturnType<typeof getEdgeFunctionServiceStatus>>
export type EdgeFunctionServiceStatusError = StudioError

export const useEdgeFunctionServiceStatusQuery = <TData = EdgeFunctionServiceStatusData>(
  { projectRef }: EdgeFunctionServiceStatusVariables,
  {
    enabled = true,
    ...options
  }: UseCustomQueryOptions<
    EdgeFunctionServiceStatusData,
    EdgeFunctionServiceStatusError,
    TData
  > = {}
) =>
  useQuery<EdgeFunctionServiceStatusData, EdgeFunctionServiceStatusError, TData>({
    queryKey: serviceStatusKeys.edgeFunctions(projectRef),
    queryFn: ({ signal }) => getEdgeFunctionServiceStatus(signal),
    enabled: enabled && typeof projectRef !== 'undefined',
    ...options,
  })

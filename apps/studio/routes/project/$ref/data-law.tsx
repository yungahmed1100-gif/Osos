import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { DATA_LAW_TABS, DataLaw } from '@/components/interfaces/DataLaw/DataLaw'
import { ProjectLayoutWithAuth } from '@/components/layouts/ProjectLayout'

export const Route = createFileRoute('/project/$ref/data-law')({
  validateSearch: z.object({ tab: z.enum(DATA_LAW_TABS).optional().catch(undefined) }),
  component: DataLawRoute,
})

function DataLawRoute() {
  const { tab = 'people' } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ProjectLayoutWithAuth>
      <DataLaw
        tab={tab}
        onTabChange={(next) => navigate({ search: { tab: next }, replace: true })}
      />
    </ProjectLayoutWithAuth>
  )
}

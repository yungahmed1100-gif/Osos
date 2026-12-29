import { createFileRoute, redirect, useLocation, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

import { useSelectedOrganizationQuery } from '@/hooks/misc/useSelectedOrganization'
import { IS_PLATFORM } from '@/lib/constants'

export const Route = createFileRoute('/project/$ref/settings/billing/usage')({
  // A self-hosted project has no bill to show.
  beforeLoad: ({ params }) => {
    if (!IS_PLATFORM) throw redirect({ to: '/project/$ref', params })
  },
  component: ProjectBillingUsage,
  staticData: { settingsLayoutTitle: 'Usage' },
})

function ProjectBillingUsage() {
  // This component is only used for redirects, as a server-side redirect can't read the hash
  const navigate = useNavigate()
  const { ref } = Route.useParams()
  const { data: organization } = useSelectedOrganizationQuery()

  const { hash } = useLocation()

  useEffect(() => {
    if (!organization) return

    if (['cpu', 'ram', 'disk_io'].includes(hash)) {
      void navigate({
        to: '/project/$ref/settings/infrastructure',
        params: { ref },
        hash,
        replace: true,
      })
    } else {
      void navigate({
        to: '/org/$slug/usage',
        params: { slug: organization.slug },
        search: { projectRef: ref },
        replace: true,
      })
    }
  }, [hash, organization, ref, navigate])

  return null
}

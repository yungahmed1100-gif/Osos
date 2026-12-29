import { createFileRoute, redirect } from '@tanstack/react-router'
import { PageContainer } from 'ui-patterns/PageContainer'
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderMeta,
  PageHeaderSummary,
  PageHeaderTitle,
} from 'ui-patterns/PageHeader'

import { IntegrationSettings } from '@/components/interfaces/Settings/Integrations/IntegrationsSettings'
import { IS_PLATFORM } from '@/lib/constants'

export const Route = createFileRoute('/project/$ref/settings/integrations')({
  // GitHub and Vercel connections need the hosted platform.
  beforeLoad: ({ params }) => {
    if (!IS_PLATFORM) throw redirect({ to: '/project/$ref', params })
  },
  component: ProjectSettingsIntegrations,
  staticData: { settingsLayoutTitle: 'Integrations' },
})

function ProjectSettingsIntegrations() {
  return (
    <>
      <PageHeader size="small">
        <PageHeaderMeta>
          <PageHeaderSummary>
            <PageHeaderTitle>Integrations</PageHeaderTitle>
            <PageHeaderDescription>Connect external services to your project</PageHeaderDescription>
          </PageHeaderSummary>
        </PageHeaderMeta>
      </PageHeader>
      <PageContainer size="small">
        <IntegrationSettings />
      </PageContainer>
    </>
  )
}

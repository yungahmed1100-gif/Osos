import { CircleCheckIcon, CircleIcon } from 'lucide-react'
import { Button, Card, CardContent, Tabs, TabsContent, TabsList, TabsTrigger } from 'ui'
import { Admonition } from 'ui-patterns/Admonition'
import { PageContainer } from 'ui-patterns/PageContainer'
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderMeta,
  PageHeaderSummary,
  PageHeaderTitle,
} from 'ui-patterns/PageHeader'
import { PageSection, PageSectionContent } from 'ui-patterns/PageSection'
import { GenericSkeletonLoader } from 'ui-patterns/ShimmeringLoader'

import { getChecklist } from './DataLaw.utils'
import {
  ActivitySection,
  BreachesSection,
  ConsentSection,
  RecordsSection,
  RequestsSection,
} from './DataLawSections'
import { PeopleSection } from './PeopleSection'
import { useDataLawMutation } from '@/data/data-law/data-law-mutation'
import { useDataLawQuery } from '@/data/data-law/data-law-query'
import { useSelectedProjectQuery } from '@/hooks/misc/useSelectedProject'

export const DATA_LAW_TABS = [
  'people',
  'requests',
  'consent',
  'breaches',
  'records',
  'activity',
] as const
export type DataLawTab = (typeof DATA_LAW_TABS)[number]

const TAB_LABELS: Record<DataLawTab, string> = {
  people: 'People',
  requests: 'Requests',
  consent: 'Consent',
  breaches: 'Breaches',
  records: 'Processing record',
  activity: 'Activity',
}

interface DataLawProps {
  tab: DataLawTab
  onTabChange: (tab: DataLawTab) => void
}

export const DataLaw = ({ tab, onTabChange }: DataLawProps) => {
  const { data: project } = useSelectedProjectQuery()
  const connection = { projectRef: project?.ref, connectionString: project?.connectionString }
  const query = useDataLawQuery(connection)
  const mutation = useDataLawMutation(connection)
  const { data } = query

  return (
    <div className="w-full">
      <PageHeader size="large">
        <PageHeaderMeta>
          <PageHeaderSummary>
            <PageHeaderTitle>Data law</PageHeaderTitle>
            <PageHeaderDescription>
              Tools to help you follow Oman’s Personal Data Protection Law. They do not replace a
              lawyer.
            </PageHeaderDescription>
          </PageHeaderSummary>
        </PageHeaderMeta>
      </PageHeader>
      <PageContainer size="large">
        <PageSection>
          <PageSectionContent>
            {query.isPending && <GenericSkeletonLoader />}
            {query.isError && (
              <Admonition
                type="warning"
                layout="responsive"
                title="Data law tools could not be loaded"
                description={query.error.message}
                actions={
                  <Button
                    variant="default"
                    loading={query.isFetching}
                    onClick={() => query.refetch()}
                  >
                    Try again
                  </Button>
                }
              />
            )}
            {query.isSuccess && data === null && (
              <Card>
                <CardContent className="flex flex-col items-start gap-4 py-8">
                  <div className="max-w-2xl">
                    <h2 className="text-lg">Turn on data law tools</h2>
                    <p className="mt-1 text-sm text-foreground-light">
                      This adds a separate “osos_law” area to your database for consent, requests,
                      breaches and an activity log. Your own tables do not change until you mark
                      them.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    loading={mutation.isPending}
                    onClick={() => mutation.mutate({ type: 'install' })}
                  >
                    Turn on
                  </Button>
                </CardContent>
              </Card>
            )}
            {data && (
              <div className="flex flex-col gap-8">
                <ul
                  aria-label="Checklist"
                  className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 xl:grid-cols-4"
                >
                  {getChecklist(data).map((item) => (
                    <li
                      key={item.label}
                      className="flex items-start gap-3 bg-surface-100 p-4 text-sm"
                    >
                      {item.isDone ? (
                        <CircleCheckIcon aria-hidden className="size-5 shrink-0 text-brand" />
                      ) : (
                        <CircleIcon aria-hidden className="size-5 shrink-0 text-warning" />
                      )}
                      <span>
                        {item.label}
                        <span className="block text-foreground-light">
                          {item.isDone ? 'Done' : 'Needs work'}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                <Tabs value={tab} onValueChange={(value) => onTabChange(value as DataLawTab)}>
                  <TabsList className="flex gap-x-5 overflow-x-auto">
                    {DATA_LAW_TABS.map((key) => (
                      <TabsTrigger key={key} value={key}>
                        {TAB_LABELS[key]}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  <TabsContent value="people" className="pt-4">
                    <PeopleSection data={data} mutation={mutation} connection={connection} />
                  </TabsContent>
                  <TabsContent value="requests" className="pt-4">
                    <RequestsSection data={data} mutation={mutation} />
                  </TabsContent>
                  <TabsContent value="consent" className="pt-4">
                    <ConsentSection data={data} mutation={mutation} />
                  </TabsContent>
                  <TabsContent value="breaches" className="pt-4">
                    <BreachesSection data={data} mutation={mutation} />
                  </TabsContent>
                  <TabsContent value="records" className="pt-4">
                    <RecordsSection data={data} mutation={mutation} />
                  </TabsContent>
                  <TabsContent value="activity" className="pt-4">
                    <ActivitySection data={data} />
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </PageSectionContent>
        </PageSection>
      </PageContainer>
    </div>
  )
}

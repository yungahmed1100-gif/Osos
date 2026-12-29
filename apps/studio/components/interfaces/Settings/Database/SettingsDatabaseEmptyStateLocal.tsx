import { Card, CardContent, CardHeader, CardTitle } from 'ui'

import { DocsButton } from '@/components/ui/DocsButton'
import { DOCS_URL } from '@/lib/constants'

export function SettingsDatabaseEmptyStateLocal() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Database settings</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-foreground-light mb-4">
          Change settings in{' '}
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="https://github.com/yungahmed1100-gif/Osos/blob/main/docker/.env.example"
          >
            .env file
          </a>{' '}
          and{' '}
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="https://github.com/yungahmed1100-gif/Osos/blob/main/docker/docker-compose.yml"
          >
            docker-compose.yml
          </a>
          .
        </p>
        <DocsButton href={`${DOCS_URL}/guides/self-hosting/docker#configuring-and-securing-osos`} />
      </CardContent>
    </Card>
  )
}

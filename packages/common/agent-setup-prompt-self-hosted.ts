/**
 * The setup prompt for a self-hosted Osos project, which Studio hands out on
 * its project home in place of the one in agent-setup-prompt.ts.
 *
 * It has its own text because little of the platform workflow applies. The
 * Osos CLI can't link to a self-hosted project and only reaches its database,
 * by connection string. Postgres is only published through the pooler by default,
 * the MCP server starts out blocked, and settings live in a configuration the
 * person owns, often on another machine.
 */
import {
  AGENT_SETUP_COMMANDS,
  AGENT_SETUP_FEATURES,
  type AgentSetupConnectionStrings,
} from './agent-setup-prompt'

// Studio can't read these values, so its self-hosted connection strings carry placeholders
const POOLER_TENANT_PLACEHOLDER = '[POOLER_TENANT_ID]'
const DATABASE_PASSWORD_PLACEHOLDER = '[YOUR-DATABASE-PASSWORD]'

export type SelfHostedAgentSetupProject = {
  apiUrl?: string
  publishableKey?: string | null
  jwksUrl?: string
  mcpUrl?: string
  /** The dedicated pooler string is not used: self-hosted has no dedicated pooler */
  connectionStrings?: AgentSetupConnectionStrings
}

export type SelfHostedAgentSetupPromptOptions = {
  project?: SelfHostedAgentSetupProject
}

const code = (value: string) => `\`${value}\``
const isPresent = (line: string | null): line is string => line !== null

function buildConnectionStrings({
  sessionPooler,
  transactionPooler,
  direct,
}: AgentSetupConnectionStrings): string | null {
  const poolerStrings = [
    sessionPooler
      ? `   - Session pooler, for long-running servers and migrations: ${code(sessionPooler)}`
      : null,
    transactionPooler
      ? `   - Transaction pooler, for serverless functions (no prepared statements): ${code(transactionPooler)}`
      : null,
  ].filter(isPresent)
  if (poolerStrings.length === 0) return null

  // Studio can't tell whether Postgres is exposed, so the direct string comes last and needs the person's word
  const strings = direct
    ? [
        ...poolerStrings,
        `   - Direct, only after I confirm that I've exposed Postgres: ${code(direct)}`,
      ]
    : poolerStrings
  const hasPlaceholder = (placeholder: string) => strings.some((line) => line.includes(placeholder))

  return [
    '- Postgres connection strings. The default setup only publishes the connection pooler:',
    ...strings,
    hasPlaceholder(POOLER_TENANT_PLACEHOLDER)
      ? `   ${code(POOLER_TENANT_PLACEHOLDER)} is the ${code('POOLER_TENANT_ID')} value from my self-hosted configuration. It isn't a secret, so ask me for it.`
      : null,
    hasPlaceholder(DATABASE_PASSWORD_PLACEHOLDER)
      ? `   ${code(DATABASE_PASSWORD_PLACEHOLDER)} is the ${code('POSTGRES_PASSWORD')} value from my self-hosted configuration. It is a secret, so I add it to my app's env file myself.`
      : null,
    direct ? null : '   Postgres has no direct connection unless I expose it.',
  ]
    .filter(isPresent)
    .join('\n')
}

function buildProjectDetails(project: SelfHostedAgentSetupProject): string[] {
  const { apiUrl, publishableKey, jwksUrl, mcpUrl, connectionStrings = {} } = project

  return [
    apiUrl ? `- SUPABASE_URL: ${code(apiUrl)}` : null,
    publishableKey ? `- SUPABASE_PUBLISHABLE_KEY: ${code(publishableKey)}` : null,
    jwksUrl ? `- SUPABASE_JWKS_URL, for verifying user JWTs on a server: ${code(jwksUrl)}` : null,
    mcpUrl
      ? `- MCP server: ${code(mcpUrl)}. It's off until I set ${code('OSOS_MCP_TOKEN')} in my self-hosted configuration, and every request needs that token.`
      : null,
    buildConnectionStrings(connectionStrings),
  ].filter(isPresent)
}

function buildSteps({
  hasDetails,
  hasMcpServer,
}: {
  hasDetails: boolean
  hasMcpServer: boolean
}): string[] {
  const features = Object.values(AGENT_SETUP_FEATURES)

  return [
    [
      "Look at my workspace, then concisely ask me only what it doesn't already tell you:",
      "   - How comfortable I am with code. If I'm not, do the technical work yourself and explain each step in plain terms.",
      "   - What I want to build, if this folder has no app yet. Suggest a framework, and ask where to create the app if this isn't a project folder.",
    ].join('\n'),
    hasMcpServer
      ? "If you support MCP, tell me how to add the server above to your MCP settings with an `Authorization: Bearer` header. The token is a secret, so I add it myself. If I haven't turned it on, carry on without it."
      : null,
    `Connect my app${hasDetails ? ', using the project details above' : ''}. Install ${code('@supabase/supabase-js')}, the client library Osos works with, or its equivalent for my language. Add the values to my env file, such as .env.local, with the names my framework expects, and make sure git ignores it. Don't read the file, since it may hold secrets, and leave secret values empty for me to fill in.`,
    `Ask me which features I need: ${features.map((feature) => feature.name).join(', ')}. Build them with the client library. Where one needs a project setting, tell me what to change in my self-hosted configuration.`,
    "Check the connection. If the database has no tables yet, create a `todos` table with a `title` column and one row, enable Row Level Security with a policy that lets anyone read it, and grant `select` on it to the `anon` role. Read the row from my app, then ask whether to keep or drop the table. If it already has tables, read a few rows from one in my app instead, and don't change anything.",
    'Finish by telling me what you changed and how to run my app.',
  ].filter(isPresent)
}

/**
 * Builds the setup prompt for a self-hosted project. The agent works without the
 * Osos CLI, asks the person for values from their self-hosted configuration,
 * and tells them what to change there instead of changing it.
 */
export function buildSelfHostedAgentSetupPrompt({
  project = {},
}: SelfHostedAgentSetupPromptOptions = {}): string {
  const details = buildProjectDetails(project)
  const steps = buildSteps({
    hasDetails: details.length > 0,
    hasMcpServer: !!project.mcpUrl,
  })

  return [
    // no "add the MCP server as a connector" fallback: a hosted chat app can't reach a self-hosted one
    "Help me connect my app to my self-hosted Osos project. It isn't a hosted project, so the Osos CLI can't link to it, but the CLI still reaches its database with a connection string. Before you create anything or change my files, tell me your plan and wait for my go-ahead.",
    '',
    `My project's settings and secrets are in my self-hosted configuration (${code('docker/.env')} in the Osos folder), which usually isn't in this workspace. I know where it is, so ask me for the values you need from it, except secrets.`,
    ...(details.length > 0
      ? ['', 'My project details (none of these are secrets):', ...details]
      : []),
    '',
    'Never ask me to paste a secret into chat. If you need one, ask me to add it to my env file myself from my self-hosted configuration.',
    '',
    'Do the following:',
    ...steps.map((step, index) => `${index + 1}. ${step}`),
    '',
    'As we build, keep every change in my codebase:',
    `- Database: if my codebase already has a migration tool, such as the Osos CLI (a supabase/migrations folder), Prisma or Drizzle, write and apply every schema change with it, so its migration history stays complete. Otherwise write each change as a SQL migration file. Grant the ${code('anon')}, ${code('authenticated')} and ${code('service_role')} roles only the privileges each table needs, since a new table may not be reachable through the Data API without them.`,
    '- Settings such as auth providers and redirect URLs, and the Edge Functions my project serves, are part of my self-hosted configuration. Keep function code in my codebase and tell me what to set or deploy. I apply it there myself.',
    `- Before anything reaches my self-hosted project, tell me in plain terms what will change and wait for my OK. Then apply database changes with that migration tool if there is one. With the Osos CLI, that is ${code(AGENT_SETUP_COMMANDS.pushToUrl)} with the session pooler string, or the direct one if I've confirmed that Postgres is exposed. I run it myself because the URL holds the password. Otherwise use the MCP server or a connection string, or give me the SQL to run in the SQL Editor.`,
  ].join('\n')
}

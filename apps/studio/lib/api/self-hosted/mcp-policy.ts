import { createHash, timingSafeEqual } from 'node:crypto'
import type { DatabaseOperations } from '@supabase/mcp-server-supabase/platform'

import { PgMetaDatabaseError } from './types'
import { getBearerToken } from '@/lib/api/apiHelpers'

// An allowlist, not a blocklist: a tool added by an upstream update stays hidden until it is
// reviewed for whether it can return customer records.
const BUILD_TOOLS: ReadonlySet<string> = new Set([
  'list_tables',
  'list_extensions',
  'list_migrations',
  'apply_migration',
  'get_issues',
  'get_advisors',
  'get_project_url',
  'get_publishable_keys',
  'generate_typescript_types',
])

// `docs` and `feedback` are left out because both send text to servers outside Oman.
export const MCP_FEATURE_GROUPS = ['database', 'development', 'debugging'] as const

export type McpAuthResult = 'ok' | 'disabled' | 'unauthorized'

const sha256 = (value: string) => createHash('sha256').update(value).digest()

export function authorizeMcpRequest(headers: Headers): McpAuthResult {
  const expected = process.env.OSOS_MCP_TOKEN
  if (!expected) return 'disabled'

  const provided = getBearerToken(headers.get('authorization'))
  if (!provided) return 'unauthorized'

  // Hashing first gives timingSafeEqual the equal-length inputs it requires.
  return timingSafeEqual(sha256(provided), sha256(expected)) ? 'ok' : 'unauthorized'
}

/** The project owner's opt-in to let agents read records and logs. */
export function isMcpDataAccessEnabled(): boolean {
  return process.env.OSOS_MCP_DATA_ACCESS === 'true'
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Returns the first tool call in a JSON-RPC body that build-only access does not allow. */
export function findBlockedToolCall(body: unknown): { id: unknown; name: string } | undefined {
  const messages = Array.isArray(body) ? body : [body]

  for (const message of messages) {
    if (!isRecord(message) || message.method !== 'tools/call') continue
    const name = isRecord(message.params) ? message.params.name : undefined
    if (typeof name === 'string' && BUILD_TOOLS.has(name)) continue
    return { id: message.id ?? null, name: String(name) }
  }

  return undefined
}

function filterMessage(message: unknown): unknown {
  if (!isRecord(message) || !isRecord(message.result) || !Array.isArray(message.result.tools)) {
    return message
  }
  const tools = message.result.tools.filter(
    (tool: unknown) => isRecord(tool) && BUILD_TOOLS.has(String(tool.name))
  )
  return { ...message, result: { ...message.result, tools } }
}

/** Removes blocked tools from a `tools/list` response, so agents don't try to call them. */
export function filterListedTools(body: unknown): unknown {
  return Array.isArray(body) ? body.map(filterMessage) : filterMessage(body)
}

const SAFE_ERROR_DESCRIPTIONS: Readonly<Record<string, string>> = {
  '22P02': 'invalid text representation',
  '23502': 'not-null violation',
  '23503': 'foreign key violation',
  '23505': 'unique violation',
  '23514': 'check violation',
  '42501': 'insufficient privilege',
  '42601': 'syntax error',
  '42701': 'duplicate column',
  '42703': 'undefined column',
  '42704': 'undefined object',
  '42710': 'duplicate object',
  '42804': 'datatype mismatch',
  '42883': 'undefined function',
  '42P01': 'undefined table',
  '42P07': 'duplicate table',
}

/**
 * Postgres errors can quote row values ("Key (email)=(a@b.om) already exists"), so a failed
 * migration would hand records to the agent. Only the kind of error is passed on.
 */
export function withRedactedMigrationErrors(database: DatabaseOperations): DatabaseOperations {
  return {
    ...database,
    async applyMigration(projectRef, options) {
      try {
        await database.applyMigration(projectRef, options)
      } catch (error) {
        const code = error instanceof PgMetaDatabaseError ? error.code : undefined
        const description = code ? SAFE_ERROR_DESCRIPTIONS[code] : undefined
        const reason = description ? `${description} (${code})` : 'database error'
        throw new Error(
          `Migration failed: ${reason}. Details are hidden because this project does not let agents read data.`
        )
      }
    },
  }
}

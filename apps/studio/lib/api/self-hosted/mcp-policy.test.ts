import type { DatabaseOperations } from '@supabase/mcp-server-supabase/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  authorizeMcpRequest,
  filterListedTools,
  findBlockedToolCall,
  withRedactedMigrationErrors,
} from './mcp-policy'
import { PgMetaDatabaseError } from './types'

afterEach(() => vi.unstubAllEnvs())

const call = (name: unknown, id = 1) => ({
  jsonrpc: '2.0',
  id,
  method: 'tools/call',
  params: { name },
})

describe('authorizeMcpRequest', () => {
  it.each([
    ['no token is configured', '', 'Bearer anything', 'disabled'],
    ['the header is missing', 'secret', undefined, 'unauthorized'],
    ['the token is wrong', 'secret', 'Bearer secreT', 'unauthorized'],
    ['the token matches', 'secret', 'Bearer secret', 'ok'],
  ])('when %s', (_case, token, authorization, expected) => {
    vi.stubEnv('OSOS_MCP_TOKEN', token)
    const headers = new Headers(authorization ? { authorization } : {})

    expect(authorizeMcpRequest(headers)).toBe(expected)
  })
})

describe('findBlockedToolCall', () => {
  it('allows building and blocks reading, unknown and malformed calls', () => {
    expect(findBlockedToolCall(call('apply_migration'))).toBeUndefined()
    expect(findBlockedToolCall(call('execute_sql'))).toEqual({ id: 1, name: 'execute_sql' })
    expect(findBlockedToolCall(call('a_future_tool'))).toMatchObject({ name: 'a_future_tool' })
    expect(findBlockedToolCall(call(['apply_migration']))).toBeDefined()
  })

  it('finds a blocked call hidden in a batch', () => {
    expect(findBlockedToolCall([call('list_tables'), call('query_logs', 2)])).toEqual({
      id: 2,
      name: 'query_logs',
    })
  })
})

describe('filterListedTools', () => {
  it('keeps other results unchanged', () => {
    const body = { jsonrpc: '2.0', id: 1, result: { content: [] } }
    expect(filterListedTools(body)).toEqual(body)
  })
})

describe('withRedactedMigrationErrors', () => {
  const failWith = (error: Error) =>
    withRedactedMigrationErrors({
      applyMigration: () => Promise.reject(error),
    } as unknown as DatabaseOperations).applyMigration('default', { name: 'm', query: 'select 1' })

  it.each([
    ['23505', 'unique violation (23505)'],
    ['P0001', 'database error'],
  ])('hides row values in a %s error', async (code, reason) => {
    const error = new PgMetaDatabaseError(
      'Key (email)=(ali@example.om)',
      code,
      400,
      'ali@example.om'
    )
    const thrown: Error = await failWith(error).then(
      () => new Error('did not fail'),
      (e) => e
    )

    expect(thrown.message).toContain(reason)
    expect(thrown.message).not.toContain('ali@example.om')
  })
})

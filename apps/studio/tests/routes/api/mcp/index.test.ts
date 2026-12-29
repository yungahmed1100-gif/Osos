import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Route } from '@/routes/api/mcp/index'

const TOKEN = 'test-mcp-token'

const DATA_TOOLS = ['execute_sql', 'query_logs']

const UNSUPPORTED_TOOLS = [
  'search_docs',
  'submit_feedback',
  'delete_feedback',
  'create_project',
  'create_branch',
  'deploy_edge_function',
  'create_edge_function_secret',
  'list_storage_buckets',
  'create_notebook',
  'list_notebooks',
  'get_notebook',
  'run_notebook',
  'delete_notebook',
  'show_issues',
  'app_paginate_issues',
  'app_get_issue',
  'show_query',
  'app_run_query',
]

const appsMeta = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientCapabilities': {
    extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: ['text/html;profile=mcp-app'] } },
  },
}

function postMcp(method: string, params: Record<string, unknown> = {}, search = '', token = TOKEN) {
  const handlers = Route.options.server?.handlers as {
    POST: (ctx: { request: Request }) => Promise<Response>
  }
  return handlers.POST({
    request: new Request(`http://localhost/api/mcp${search}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
  })
}

async function mcpRequest(method: string, params: Record<string, unknown> = {}) {
  const response = await postMcp(method, params)
  return response.json()
}

beforeEach(() => vi.stubEnv('OSOS_MCP_TOKEN', TOKEN))
afterEach(() => vi.unstubAllEnvs())

describe('self-hosted /api/mcp', () => {
  it('rejects requests without the right token, and all requests when none is set', async () => {
    expect((await postMcp('tools/list', {}, '', 'wrong')).status).toBe(401)

    vi.stubEnv('OSOS_MCP_TOKEN', '')
    expect((await postMcp('tools/list')).status).toBe(403)
  })

  it('never answers a GET with a page', async () => {
    const handlers = Route.options.server?.handlers as unknown as {
      GET: (ctx: { request: Request }) => Response
    }
    const getMcp = (headers?: HeadersInit) =>
      handlers.GET({ request: new Request('http://localhost/api/mcp', { headers }) })

    expect(getMcp().status).toBe(401)
    expect(getMcp({ Authorization: `Bearer ${TOKEN}` }).status).toBe(405)

    vi.stubEnv('OSOS_MCP_TOKEN', '')
    expect(getMcp().status).toBe(403)
  })

  it('lists build tools only by default', async () => {
    const { result } = await mcpRequest('tools/list', { _meta: appsMeta })
    const names: string[] = result.tools.map((tool: { name: string }) => tool.name)

    expect(names).toEqual(expect.arrayContaining(['apply_migration', 'list_tables', 'get_issues']))
    expect(names.filter((name) => [...DATA_TOOLS, ...UNSUPPORTED_TOOLS].includes(name))).toEqual([])
  })

  it.each(DATA_TOOLS)('refuses to call %s by default', async (name) => {
    const body = await mcpRequest('tools/call', { name, arguments: {} })

    expect(body.error.message).toMatch(/does not let agents read data/)
  })

  it('lists data tools once the owner allows data access', async () => {
    vi.stubEnv('OSOS_MCP_DATA_ACCESS', 'true')
    const { result } = await mcpRequest('tools/list', { _meta: appsMeta })
    const names: string[] = result.tools.map((tool: { name: string }) => tool.name)

    expect(names).toEqual(expect.arrayContaining(DATA_TOOLS))
    expect(names.filter((name) => UNSUPPORTED_TOOLS.includes(name))).toEqual([])
  })

  it.each(UNSUPPORTED_TOOLS)('refuses to call %s', async (name) => {
    const body = await mcpRequest('tools/call', { name, arguments: {}, _meta: appsMeta })

    expect(body.result?.isError ?? true).toBe(true)
    expect(JSON.stringify(body)).toMatch(/not found|unknown tool/i)
  })
})

describe('/api/mcp query validation', () => {
  it('accepts supported feature groups', async () => {
    const response = await postMcp('tools/list', {}, '?features=database,development')

    expect(response.status).toBe(200)
  })

  it.each(['docs', 'feedback', 'notebooks', 'apps', 'invalid,unknown'])(
    'rejects the %s feature groups',
    async (features) => {
      const response = await postMcp('tools/list', {}, `?features=${features}`)

      expect(response.status).toBe(400)
      expect(await response.json()).toHaveProperty('error.features')
    }
  )
})

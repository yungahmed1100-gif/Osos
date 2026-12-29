import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { createSupabaseMcpServer } from '@supabase/mcp-server-supabase'
import { createFileRoute } from '@tanstack/react-router'
import { stripIndent } from 'common-tags'
import { z } from 'zod'

import { commaSeparatedStringIntoArray, zBooleanString } from '@/lib/api/apiHelpers'
import { getSelfHostedPlatform } from '@/lib/api/self-hosted/mcp'
import {
  authorizeMcpRequest,
  filterListedTools,
  findBlockedToolCall,
  isMcpDataAccessEnabled,
  MCP_FEATURE_GROUPS,
  withRedactedMigrationErrors,
} from '@/lib/api/self-hosted/mcp-policy'
import { DEFAULT_PROJECT } from '@/lib/constants/api'

const supportedFeatureGroupSchema = z.enum(MCP_FEATURE_GROUPS)

const mcpQuerySchema = z.object({
  features: z
    .string()
    .transform(commaSeparatedStringIntoArray)
    .optional()
    .describe(
      stripIndent`
        A comma-separated list of feature groups to filter tools by. If not provided, all tools are available.

        The following feature groups are supported: ${supportedFeatureGroupSchema.options.map((group) => `\`${group}\``).join(', ')}.
      `
    )
    .pipe(z.array(supportedFeatureGroupSchema).optional()),
  read_only: zBooleanString()
    .default('false')
    .describe(
      'Indicates whether or not the MCP server should operate in read-only mode. This prevents write operations on any of your databases by executing SQL as a read-only Postgres user.'
    ),
})

const jsonRpcError = (id: unknown, code: number, message: string, status: number) =>
  Response.json({ jsonrpc: '2.0', id, error: { code, message } }, { status })

const getAuthError = (request: Request) => {
  const auth = authorizeMcpRequest(request.headers)
  if (auth === 'disabled') {
    return Response.json({ error: 'MCP is not enabled for this project' }, { status: 403 })
  }
  if (auth === 'unauthorized') {
    return Response.json(
      { error: 'A valid MCP access token is required' },
      { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } }
    )
  }
  return undefined
}

// Without this, a GET falls through to the dashboard's page and looks like a working endpoint.
// There is no event stream to offer: the server is stateless and answers in JSON.
const GET = ({ request }: { request: Request }) =>
  getAuthError(request) ??
  Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'POST' } })

const POST = async ({ request }: { request: Request }) => {
  const authError = getAuthError(request)
  if (authError) return authError

  const url = new URL(request.url)
  const query = Object.fromEntries(url.searchParams.entries())
  const { error, data } = mcpQuerySchema.safeParse(query)

  if (error) {
    return new Response(JSON.stringify({ error: error.flatten().fieldErrors }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const { features = [...MCP_FEATURE_GROUPS], read_only } = data

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonRpcError(null, -32700, 'Parse error', 400)
  }

  const canReadData = isMcpDataAccessEnabled()
  if (!canReadData) {
    const blocked = findBlockedToolCall(body)
    if (blocked) {
      return jsonRpcError(
        blocked.id,
        -32602,
        `Tool ${blocked.name} not found. This project does not let agents read data.`,
        200
      )
    }
  }

  // The MCP token is for this endpoint only, so it is not forwarded to other services.
  const headers = new Headers(request.headers)
  headers.delete('authorization')

  const selfHostedPlatform = getSelfHostedPlatform({ headers })
  const platform = canReadData
    ? selfHostedPlatform
    : {
        ...selfHostedPlatform,
        database: withRedactedMigrationErrors(selfHostedPlatform.database!),
      }

  try {
    const server = createSupabaseMcpServer({
      platform,
      projectId: DEFAULT_PROJECT.ref,
      features,
      readOnly: read_only,
    })

    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // Stateless, don't use session management
      enableJsonResponse: true, // Stateless, discourage SSE streams
    })

    await server.connect(transport)
    // Passing the parsed body means the checked message is the one that runs.
    const response = await transport.handleRequest(request, { parsedBody: body })
    const isJson = response.headers.get('content-type')?.includes('application/json')
    if (canReadData || !isJson) return response

    return Response.json(filterListedTools(await response.json()), { status: response.status })
  } catch (err) {
    // Errors at this point will be due to MCP setup issues. Subsequent
    // errors are handled at the JSON-RPC level inside the protocol.
    if (err instanceof Error) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    // `err` here is a non-Error throw, so stringify a safe representation
    // rather than embedding the raw value — a circular/non-serializable
    // object would make JSON.stringify throw inside the catch and turn this
    // into an unhandled 500.
    return new Response(
      JSON.stringify({ error: 'Unable to process MCP request', cause: String(err) }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

export const Route = createFileRoute('/api/mcp/')({
  server: {
    handlers: {
      GET,
      POST,
    },
  },
})

import { store } from './storage'

type Rpc = { jsonrpc: '2.0'; id: number; result?: unknown; error?: { message: string } }

async function rpc(url: string, method: string, params: Record<string, unknown> = {}) {
  const target = `/api/mcp?url=${encodeURIComponent(url)}`
  const response = await fetch(target, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
  })
  const data = (await response.json()) as Rpc
  if (data.error) throw new Error(data.error.message)
  return data.result
}

export async function mcpTools(url: string) {
  const result = (await rpc(url, 'tools/list')) as { tools?: { name: string; description?: string }[] }
  return result.tools || []
}

export async function mcpCall(url: string, name: string, args: Record<string, unknown>) {
  const result = await rpc(url, 'tools/call', { name, arguments: args })
  return typeof result === 'string' ? result : JSON.stringify(result, null, 2)
}

export async function callNamedMcp(serverName: string, tool: string, argsJson: string) {
  const server = store.mcp().find((m) => m.connected && (m.name.toLowerCase() === serverName.toLowerCase() || m.id === serverName))
  if (!server) return `${serverName} is not connected. Add it under Connections → MCP.`
  let args: Record<string, unknown> = {}
  try {
    args = argsJson ? (JSON.parse(argsJson) as Record<string, unknown>) : {}
  } catch {
    return 'arguments must be JSON'
  }
  try {
    return await mcpCall(server.url, tool, args)
  } catch (error) {
    return error instanceof Error ? error.message : 'MCP call failed'
  }
}

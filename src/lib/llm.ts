import { store } from './storage'
import type { Settings } from './types'

export type ToolCall = {
  id: string
  name: string
  arguments: string
}

export type LlmMessage = {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  tool_call_id?: string
  name?: string
  tool_calls?: ToolCall[]
}

export const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'snapshot_page',
      description:
        'Read the live tab as structure: clickable links, buttons, inputs, plus text. Prefer this before click or type, and after any navigation.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'click',
      description: 'Click a control on the live tab by snapshot id (e1) or visible name (Pricing, Get started). Asks the user first if the action looks irreversible.',
      parameters: {
        type: 'object',
        properties: { target: { type: 'string' } },
        required: ['target'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'type_text',
      description: 'Type into an input on the live tab by snapshot id or field name/placeholder.',
      parameters: {
        type: 'object',
        properties: {
          target: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['target', 'text'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'scroll_page',
      description: 'Scroll the live tab. amount: down, up, page, or a pixel number.',
      parameters: {
        type: 'object',
        properties: { amount: { type: 'string' } },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'read_page',
      description: 'Read the page the user is currently viewing. Call this before answering questions about "this page".',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'navigate',
      description: 'Navigate the active tab to a URL.',
      parameters: {
        type: 'object',
        properties: { url: { type: 'string' } },
        required: ['url'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'open_tab',
      description: 'Open a URL in a new tab.',
      parameters: {
        type: 'object',
        properties: { url: { type: 'string' } },
        required: ['url'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_web',
      description: 'Search the web with DuckDuckGo and return top results.',
      parameters: {
        type: 'object',
        properties: { query: { type: 'string' } },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'remember',
      description: 'Save a durable memory about the user, a person, a company, or a workflow. The user can edit these later.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['title', 'body'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'read_all_tabs',
      description: 'Read every open tab. Use for compare, multi-source research, and "these pages".',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'save_artifact',
      description: 'Save a finished deck, brief, sheet, or note into Tomato artifacts.',
      parameters: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: ['deck', 'brief', 'sheet', 'note'] },
          title: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['kind', 'title', 'body'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'parallel_research',
      description:
        'Search the public web and read several sources at once. Use for leads, companies, or candidates. Does not log into LinkedIn.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          count: { type: 'string' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'company_research',
      description:
        'One public-web reader per named company (pricing, positioning, reviews). Use for competitive briefs. Pass comma-separated names.',
      parameters: {
        type: 'object',
        properties: {
          names: { type: 'string' },
          query: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'log_pipeline',
      description:
        'Save a local CRM/ATS row (lead or candidate). Never writes to HubSpot/Ashby. Channel: connection, dm, inmail, email, skip.',
      parameters: {
        type: 'object',
        properties: {
          kind: { type: 'string' },
          name: { type: 'string' },
          company: { type: 'string' },
          role: { type: 'string' },
          channel: { type: 'string' },
          fit: { type: 'string' },
          url: { type: 'string' },
          note: { type: 'string' },
          draft: { type: 'string' },
        },
        required: ['company'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_pipeline',
      description: 'List the local sales/talent pipeline, including next-touch follow-ups.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'draft_to_app',
      description:
        'Save a local draft for a connected app (Gmail, HubSpot, Sheets, Slack, Notion). Never sends. Asks before saving.',
      parameters: {
        type: 'object',
        properties: {
          app: { type: 'string' },
          title: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['app', 'title', 'body'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'save_skill',
      description: 'Save this workflow as a skill on the current companion so it can be rerun.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          prompt: { type: 'string' },
        },
        required: ['name', 'prompt'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'call_mcp',
      description: 'Call a connected MCP server tool. Use after listing what the user connected.',
      parameters: {
        type: 'object',
        properties: {
          server: { type: 'string' },
          tool: { type: 'string' },
          arguments: { type: 'string' },
        },
        required: ['server', 'tool'],
      },
    },
  },
] as const

function resolve(settings: Settings) {
  if (settings.provider === 'anthropic') {
    return {
      kind: 'anthropic' as const,
      url: 'https://api.anthropic.com/v1/messages',
      model: settings.model || 'claude-sonnet-4-20250514',
    }
  }
  const base =
    settings.baseUrl ||
    (settings.provider === 'openrouter' ? 'https://openrouter.ai/api/v1' : 'https://api.openai.com/v1')
  return {
    kind: 'openai' as const,
    url: `${base.replace(/\/$/, '')}/chat/completions`,
    model: settings.model || 'gpt-4o-mini',
  }
}

export async function complete(messages: LlmMessage[], settings: Settings): Promise<{ text: string; toolCalls: ToolCall[] }> {
  const target = resolve(settings)
  if (target.kind === 'anthropic') return completeAnthropic(messages, settings, target.model, target.url)
  return completeOpenAi(messages, settings, target.model, target.url)
}

async function completeOpenAi(messages: LlmMessage[], settings: Settings, model: string, url: string) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
      ...(settings.provider === 'openrouter'
        ? { 'HTTP-Referer': 'https://tomato.browser', 'X-Title': 'Tomato Browser' }
        : {}),
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      tools: TOOLS,
      messages: messages.map((m) => {
        if (m.role === 'assistant' && m.tool_calls?.length) {
          return {
            role: 'assistant',
            content: m.content || null,
            tool_calls: m.tool_calls.map((t) => ({
              id: t.id,
              type: 'function',
              function: { name: t.name, arguments: t.arguments },
            })),
          }
        }
        if (m.role === 'tool') {
          return { role: 'tool', tool_call_id: m.tool_call_id, content: m.content }
        }
        return { role: m.role, content: m.content }
      }),
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(err.slice(0, 400) || `LLM error ${response.status}`)
  }

  const data = (await response.json()) as {
    choices: {
      message: {
        content?: string
        tool_calls?: { id: string; function: { name: string; arguments: string } }[]
      }
    }[]
  }
  const message = data.choices[0]?.message
  return {
    text: message?.content || '',
    toolCalls: (message?.tool_calls || []).map((t) => ({
      id: t.id,
      name: t.function.name,
      arguments: t.function.arguments,
    })),
  }
}

async function completeAnthropic(messages: LlmMessage[], settings: Settings, model: string, url: string) {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n')
  const rest = messages.filter((m) => m.role !== 'system')

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': settings.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: 2000,
      temperature: 0.3,
      system,
      tools: TOOLS.map((t) => ({
        name: t.function.name,
        description: t.function.description,
        input_schema: t.function.parameters,
      })),
      messages: rest.map((m) => {
        if (m.role === 'tool') {
          return {
            role: 'user',
            content: [{ type: 'tool_result', tool_use_id: m.tool_call_id, content: m.content }],
          }
        }
        if (m.role === 'assistant' && m.tool_calls?.length) {
          return {
            role: 'assistant',
            content: [
              ...(m.content ? [{ type: 'text', text: m.content }] : []),
              ...m.tool_calls.map((t) => ({
                type: 'tool_use',
                id: t.id,
                name: t.name,
                input: JSON.parse(t.arguments || '{}') as unknown,
              })),
            ],
          }
        }
        return { role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }
      }),
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(err.slice(0, 400) || `Anthropic error ${response.status}`)
  }

  const data = (await response.json()) as {
    content: { type: string; text?: string; id?: string; name?: string; input?: unknown }[]
  }
  const text = data.content.filter((b) => b.type === 'text').map((b) => b.text || '').join('\n')
  const toolCalls: ToolCall[] = data.content
    .filter((b) => b.type === 'tool_use')
    .map((b) => ({
      id: b.id || `tool_${Math.random().toString(36).slice(2, 8)}`,
      name: b.name || '',
      arguments: JSON.stringify(b.input ?? {}),
    }))
  return { text, toolCalls }
}

export function hasKey(settings = store.settings()) {
  return Boolean(settings.apiKey.trim())
}

export type Provider = 'openai' | 'anthropic' | 'openrouter' | 'custom'

export type Settings = {
  provider: Provider
  apiKey: string
  model: string
  baseUrl: string
  agentMode: boolean
  planMode: boolean
  excludedHosts: string[]
}

export type Tab = {
  id: string
  url: string
  title: string
  loading: boolean
  stack?: string[]
  stackIndex?: number
}

export type Skill = {
  id: string
  name: string
  description: string
  prompt: string
  companionId?: string
  learned?: boolean
}

export type MemoryItem = {
  id: string
  title: string
  body: string
  updatedAt: number
  companionId?: string
  path?: string
}

export type AgentStep = {
  id: string
  kind: 'think' | 'tool' | 'nav' | 'read' | 'act'
  label: string
  detail?: string
  status: 'running' | 'done' | 'error'
}

export type AgentEvent =
  | { type: 'step'; step: AgentStep }
  | { type: 'step-update'; id: string; patch: Partial<AgentStep> }
  | { type: 'text'; text: string }
  | { type: 'visual'; action: VisualAction }

export type PageTarget = {
  id: string
  kind: 'link' | 'button' | 'input' | 'heading'
  name: string
  href?: string
  x: number
  y: number
  risky: boolean
}

export type PageSnapshot = {
  url: string
  title: string
  text: string
  targets: PageTarget[]
}

export type ActResult = {
  ok: boolean
  detail: string
  url: string
}

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  steps?: AgentStep[]
}

export type HistoryEntry = {
  id: string
  url: string
  title: string
  visitedAt: number
}

export type Bookmark = {
  id: string
  url: string
  title: string
}

export type Companion = {
  id: string
  name: string
  role: string
  brief: string
}

export type Connection = {
  id: string
  name: string
  blurb: string
  connected: boolean
  /** session = desktop tab you logged into. local = Tomato pipeline/artifact in that app's shape. Never OAuth. */
  mode?: 'session' | 'local'
}

export type Routine = {
  id: string
  name: string
  cadence: string
  skillId: string
  prompt: string
  enabled: boolean
  companionId?: string
  lastRunAt?: number
  /** Absolute due time for "in N days" follow-ups. */
  runAt?: number
}

export type PipelineKind = 'lead' | 'candidate' | 'account'
export type PipelineChannel = 'connection' | 'dm' | 'inmail' | 'email' | 'skip'
export type PipelineFit = 'fit' | 'maybe' | 'no'
export type PipelineStatus = 'researched' | 'drafted' | 'typed' | 'sent' | 'waiting'

export type PipelineRecord = {
  id: string
  kind: PipelineKind
  name: string
  company: string
  role: string
  channel: PipelineChannel
  fit: PipelineFit
  status: PipelineStatus
  sourceUrl: string
  note: string
  draft?: string
  nextTouchAt?: number
  companionId?: string
  createdAt: number
  updatedAt: number
}

export type Artifact = {
  id: string
  kind: 'deck' | 'brief' | 'sheet' | 'note'
  title: string
  body: string
  createdAt: number
}

export type Transcript = {
  id: string
  title: string
  text: string
  createdAt: number
}

export type McpServer = {
  id: string
  name: string
  url: string
  connected: boolean
}

export type WatchItem = {
  id: string
  url: string
  title: string
  fingerprint: string
  lastChecked: number
  changed: boolean
  enabled: boolean
}

export type VaultItem = {
  id: string
  host: string
  username: string
  secret: string
  updatedAt: number
}

export type DownloadItem = {
  id: string
  name: string
  url: string
  state: 'progress' | 'done' | 'failed'
  path?: string
  updatedAt: number
}

export type VisualKind = 'look' | 'scroll' | 'click' | 'highlight' | 'think' | 'idle'

export type VisualAction = {
  kind: VisualKind
  x?: number
  y?: number
  w?: number
  h?: number
  label?: string
}

export type BrowserController = {
  getActiveTab: () => Tab
  navigate: (url: string) => Promise<void>
  openTab: (url: string) => Promise<void>
  readPage: () => Promise<{ url: string; title: string; text: string }>
  readAllTabs: () => Promise<{ url: string; title: string; text: string }[]>
  saveArtifact: (kind: Artifact['kind'], title: string, body: string) => void
  playVisual: (action: VisualAction) => Promise<void>
  isCancelled: () => boolean
  snapshot: () => Promise<PageSnapshot>
  click: (target: string) => Promise<ActResult>
  typeInto: (target: string, text: string) => Promise<ActResult>
  scrollPage: (amount: number) => Promise<void>
  requestConfirm: (message: string) => Promise<boolean>
  agentMode: () => boolean
  planMode: () => boolean
  isDesktop: () => boolean
}

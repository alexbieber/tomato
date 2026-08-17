import type {
  Artifact,
  Bookmark,
  ChatMessage,
  Companion,
  Connection,
  DownloadItem,
  HistoryEntry,
  McpServer,
  MemoryItem,
  PipelineRecord,
  Routine,
  Settings,
  Skill,
  Tab,
  Transcript,
  VaultItem,
  WatchItem,
} from './types'
import { DEFAULT_COMPANIONS, DEFAULT_CONNECTIONS, DEFAULT_SKILLS, defaultSettings } from './defaults'

const KEYS = {
  settings: 'tomato.settings',
  skills: 'tomato.skills',
  memory: 'tomato.memory',
  threads: 'tomato.threads',
  messages: 'tomato.messages',
  history: 'tomato.history',
  bookmarks: 'tomato.bookmarks',
  tabs: 'tomato.tabs',
  companions: 'tomato.companions',
  activeCompanion: 'tomato.activeCompanion',
  connections: 'tomato.connections',
  routines: 'tomato.routines',
  artifacts: 'tomato.artifacts',
  transcripts: 'tomato.transcripts',
  onboarded: 'tomato.onboarded',
  mcp: 'tomato.mcp',
  watches: 'tomato.watches',
  vault: 'tomato.vault',
  downloads: 'tomato.downloads',
  pipeline: 'tomato.pipeline',
} as const

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

function activeCompanionSafe() {
  return localStorage.getItem(KEYS.activeCompanion) || 'ripe'
}

function readThreads(): Record<string, ChatMessage[]> {
  const packed = read<Record<string, ChatMessage[]> | ChatMessage[] | null>(KEYS.threads, null)
  if (packed && !Array.isArray(packed)) return packed
  const legacy = read<ChatMessage[]>(KEYS.messages, [])
  if (legacy.length) return { ripe: legacy }
  return {}
}

export const store = {
  settings(): Settings {
    return { ...defaultSettings(), ...read<Partial<Settings>>(KEYS.settings, {}) }
  },
  saveSettings(value: Settings) {
    write(KEYS.settings, value)
  },
  skills(): Skill[] {
    const saved = read<Skill[] | null>(KEYS.skills, null)
    if (!saved || !saved.length) return DEFAULT_SKILLS
    const ids = new Set(saved.map((s) => s.id))
    return [...saved, ...DEFAULT_SKILLS.filter((s) => !ids.has(s.id))]
  },
  saveSkills(value: Skill[]) {
    write(KEYS.skills, value)
  },
  memory(): MemoryItem[] {
    return read(KEYS.memory, [])
  },
  saveMemory(value: MemoryItem[]) {
    write(KEYS.memory, value)
  },
  messages(companionId = activeCompanionSafe()): ChatMessage[] {
    const threads = readThreads()
    return threads[companionId] || []
  },
  saveMessages(companionId: string, value: ChatMessage[]) {
    const threads = readThreads()
    threads[companionId] = value.slice(-80)
    write(KEYS.threads, threads)
  },
  history(): HistoryEntry[] {
    return read(KEYS.history, [])
  },
  saveHistory(value: HistoryEntry[]) {
    write(KEYS.history, value.slice(0, 200))
  },
  bookmarks(): Bookmark[] {
    return read(KEYS.bookmarks, [])
  },
  saveBookmarks(value: Bookmark[]) {
    write(KEYS.bookmarks, value)
  },
  tabs(): Tab[] | null {
    return this.tabSession()?.tabs || null
  },
  tabSession(): { tabs: Tab[]; activeId: string } | null {
    const packed = read<{ tabs: Tab[]; activeId: string } | Tab[] | null>(KEYS.tabs, null)
    if (!packed) return null
    const tabs = (Array.isArray(packed) ? packed : packed.tabs).map((t) => {
      const stack = t.stack?.length ? t.stack : [t.url]
      return { ...t, loading: false, stack, stackIndex: t.stackIndex ?? stack.length - 1 }
    })
    if (!tabs.length) return null
    const activeId = Array.isArray(packed) ? tabs[0].id : packed.activeId || tabs[0].id
    return { tabs, activeId: tabs.some((t) => t.id === activeId) ? activeId : tabs[0].id }
  },
  saveTabs(tabs: Tab[], activeId: string) {
    write(KEYS.tabs, {
      activeId,
      tabs: tabs.map((t) => ({ ...t, loading: false })),
    })
  },
  companions(): Companion[] {
    const saved = read<Companion[] | null>(KEYS.companions, null)
    const base = saved && saved.length ? saved : []
    const ids = new Set(base.map((c) => c.id))
    const merged = [...base]
    for (const d of DEFAULT_COMPANIONS) {
      if (!ids.has(d.id)) merged.push(d)
    }
    return merged.length ? merged : DEFAULT_COMPANIONS
  },
  saveCompanions(value: Companion[]) {
    write(KEYS.companions, value)
  },
  activeCompanionId(): string {
    return localStorage.getItem(KEYS.activeCompanion) || 'ripe'
  },
  saveActiveCompanion(id: string) {
    localStorage.setItem(KEYS.activeCompanion, id)
  },
  connections(): Connection[] {
    const saved = read<Connection[] | null>(KEYS.connections, null)
    const byId = new Map((saved || []).map((c) => [c.id, c]))
    const merged = DEFAULT_CONNECTIONS.map((d) => {
      const s = byId.get(d.id)
      return s ? { ...d, connected: s.connected } : d
    })
    for (const s of saved || []) {
      if (!DEFAULT_CONNECTIONS.some((d) => d.id === s.id)) merged.push(s)
    }
    return merged
  },
  saveConnections(value: Connection[]) {
    write(KEYS.connections, value)
  },
  routines(): Routine[] {
    return read(KEYS.routines, [])
  },
  saveRoutines(value: Routine[]) {
    write(KEYS.routines, value)
  },
  artifacts(): Artifact[] {
    return read(KEYS.artifacts, [])
  },
  saveArtifacts(value: Artifact[]) {
    write(KEYS.artifacts, value)
  },
  transcripts(): Transcript[] {
    return read(KEYS.transcripts, [])
  },
  saveTranscripts(value: Transcript[]) {
    write(KEYS.transcripts, value)
  },
  onboarded(): boolean {
    return localStorage.getItem(KEYS.onboarded) === '1'
  },
  markOnboarded() {
    localStorage.setItem(KEYS.onboarded, '1')
  },
  mcp(): McpServer[] {
    return read(KEYS.mcp, [])
  },
  saveMcp(value: McpServer[]) {
    write(KEYS.mcp, value)
  },
  watches(): WatchItem[] {
    return read(KEYS.watches, [])
  },
  saveWatches(value: WatchItem[]) {
    write(KEYS.watches, value)
  },
  vault(): VaultItem[] {
    return read(KEYS.vault, [])
  },
  saveVault(value: VaultItem[]) {
    write(KEYS.vault, value)
  },
  downloads(): DownloadItem[] {
    return read(KEYS.downloads, [])
  },
  saveDownloads(value: DownloadItem[]) {
    write(KEYS.downloads, value.slice(0, 80))
  },
  pipeline(): PipelineRecord[] {
    return read(KEYS.pipeline, [])
  },
  savePipeline(value: PipelineRecord[]) {
    write(KEYS.pipeline, value.slice(0, 200))
  },
}

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Brain,
  Loader2,
  Mic,
  Plus,
  RotateCw,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { TomatoMark } from '../components/Logo'
import { CompanionPortrait } from '../characters/CompanionView'
import { AgentStage, scrollPageFrame } from './AgentStage'
import { ResultBody } from './ResultBody'
import { runAgent } from '../lib/agent'
import { cn, timeOfDay, uid } from '../lib/cn'
import { DEFAULT_SKILLS, NEW_TAB, newTab } from '../lib/defaults'
import { clickFrame, frameInnerText, frameUrl, inspectFrame, scrollFrame, typeFrame } from '../lib/domAct'
import { pushHistory, toggleBookmark } from '../lib/history'
import { fetchHtml, fetchReadable } from '../lib/page'
import { isPlaceholderText } from '../lib/embed'
import { LivePage } from './LivePage'
import { captureFeedback } from '../lib/feedback'
import { playbookFor, skillsForCompanion } from '../lib/playbook'
import { dueRoutines } from '../lib/routines'
import { noteWork } from '../lib/meta'
import { wait } from '../lib/runUtil'
import { matchTarget, snapshotFromPage } from '../lib/snapshot'
import { store } from '../lib/storage'
import type {
  AgentStep,
  Artifact,
  Bookmark as BookmarkT,
  BrowserController,
  ChatMessage,
  Companion,
  Connection,
  MemoryItem,
  PageSnapshot,
  PipelineRecord,
  Routine,
  Settings as SettingsT,
  Skill,
  Tab,
  Transcript,
  VisualAction,
} from '../lib/types'
import { tagSkillAsk, stripSkillTag } from '../lib/visualPlan'
import { displayUrl, hostname, normalizeInput } from '../lib/url'
import {
  ArtifactsList,
  CompanionsEditor,
  ConnectionsEditor,
  DownloadsPanel,
  FilesIDE,
  HistoryPanel,
  ImportPanel,
  MeetingsPanel,
  Onboarding,
  PipelinePanel,
  RoutinesEditor,
  VaultEditor,
  type PanelKind,
} from './workspace'
import { checkDueWatches } from '../lib/watch'

export function BrowserApp() {
  const desktop = Boolean(window.tomato?.isDesktop)
  const boot = store.tabSession()
  const [tabs, setTabs] = useState<Tab[]>(() => boot?.tabs?.length ? boot.tabs : [newTab()])
  const [activeId, setActiveId] = useState(() => boot?.activeId || tabs[0]?.id || '')
  const [companionOpen, setCompanionOpen] = useState(true)
  const [messages, setMessages] = useState<ChatMessage[]>(() => store.messages(store.activeCompanionId()))
  const [skills, setSkills] = useState<Skill[]>(() => store.skills())
  const [memory, setMemory] = useState<MemoryItem[]>(() => store.memory())
  const [settings, setSettings] = useState<SettingsT>(() => store.settings())
  const [bookmarks, setBookmarks] = useState<BookmarkT[]>(() => store.bookmarks())
  const [history, setHistory] = useState(() => store.history())
  const [running, setRunning] = useState(false)
  const [agentLabel, setAgentLabel] = useState('Ripe is working')
  const [panel, setPanel] = useState<PanelKind>('none')
  const [reader, setReader] = useState<{ url: string; text: string } | null>(null)
  const [companions, setCompanions] = useState<Companion[]>(() => store.companions())
  const [activeCompanion, setActiveCompanion] = useState(() => store.activeCompanionId())
  const [connections, setConnections] = useState<Connection[]>(() => store.connections())
  const [routines, setRoutines] = useState<Routine[]>(() => store.routines())
  const [artifacts, setArtifacts] = useState<Artifact[]>(() => store.artifacts())
  const [pipeline, setPipeline] = useState<PipelineRecord[]>(() => store.pipeline())
  const [transcripts, setTranscripts] = useState<Transcript[]>(() => store.transcripts())
  const [showOnboard, setShowOnboard] = useState(() => !store.onboarded())
  const [visual, setVisual] = useState<VisualAction | null>(null)
  const [pendingConfirm, setPendingConfirm] = useState<string | null>(null)
  const [downloads, setDownloads] = useState(() => store.downloads())
  const [vault, setVault] = useState(() => store.vault())
  const [findOpen, setFindOpen] = useState(false)
  const [findQuery, setFindQuery] = useState('')
  const cache = useRef(new Map<string, string>())
  const cancelled = useRef(false)
  const busy = useRef(false)
  const pageFrameRef = useRef<HTMLDivElement>(null)
  const readerRef = useRef<{ url: string; text: string } | null>(null)
  readerRef.current = reader
  const tabLive = useRef({ id: '', url: NEW_TAB, title: 'New tab' })
  const lastSnap = useRef<PageSnapshot | null>(null)
  const lastAsk = useRef('')
  const askRef = useRef<(text: string) => Promise<void>>(async () => {})
  const confirmWait = useRef<{ resolve: (ok: boolean) => void } | null>(null)
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const tabsRef = useRef(tabs)
  tabsRef.current = tabs
  const activeIdRef = useRef(activeId)
  activeIdRef.current = activeId

  const active = tabs.find((t) => t.id === activeId) ?? tabs[0] ?? newTab()
  if (!tabLive.current.id) {
    tabLive.current = { id: active.id, url: active.url, title: active.title }
  }

  useEffect(() => {
    if (busy.current) return
    tabLive.current = { id: active.id, url: active.url, title: active.title }
  }, [active.id, active.url, active.title])

  useEffect(() => {
    store.saveMessages(activeCompanion, messages)
  }, [messages, activeCompanion])

  useEffect(() => {
    store.saveTabs(tabs, activeId)
  }, [tabs, activeId])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        setCompanionOpen((v) => !v)
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setFindOpen(true)
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '[') {
        e.preventDefault()
        goBack()
      }
      if ((e.metaKey || e.ctrlKey) && e.key === ']') {
        e.preventDefault()
        goForward()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function updateTab(id: string, patch: Partial<Tab>) {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }

  function touchLive(id: string, url: string, title: string) {
    const live = tabLive.current
    if (!live.id || live.id === id) tabLive.current = { id, url, title }
  }

  async function go(id: string, raw: string, mode: 'push' | 'stack' = 'push') {
    const url = normalizeInput(raw)
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t
        const stack = t.stack?.length ? [...t.stack] : [t.url]
        let stackIndex = t.stackIndex ?? Math.max(0, stack.length - 1)
        if (mode === 'push' && url !== stack[stackIndex]) {
          const next = [...stack.slice(0, stackIndex + 1), url]
          return { ...t, url, loading: true, title: hostname(url), stack: next, stackIndex: next.length - 1 }
        }
        if (mode === 'stack') {
          const idx = stack.indexOf(url)
          return { ...t, url, loading: true, title: hostname(url), stack, stackIndex: idx >= 0 ? idx : stackIndex }
        }
        return { ...t, url, loading: true, title: hostname(url), stack, stackIndex }
      }),
    )
    touchLive(id, url, hostname(url))
    setReader(null)
    if (desktop && !url.startsWith('tomato://')) await wait(1200)
    if (!url.startsWith('tomato://')) {
      try {
        const page = await fetchReadable(url)
        if (!isPlaceholderText(page.text) && !desktop) cache.current.set(url, page.text)
        updateTab(id, { loading: false, title: page.title })
        touchLive(id, url, page.title)
        pushHistory({ id, url, title: page.title, loading: false })
        setHistory(store.history())
      } catch {
        updateTab(id, { loading: false })
      }
    } else {
      updateTab(id, { loading: false, title: 'New tab' })
      touchLive(id, url, 'New tab')
    }
  }

  function goBack() {
    const t = tabsRef.current.find((x) => x.id === activeIdRef.current)
    const i = t?.stackIndex ?? 0
    const stack = t?.stack || []
    if (!t || i <= 0 || !stack[i - 1]) return
    void go(t.id, stack[i - 1], 'stack')
  }

  function goForward() {
    const t = tabsRef.current.find((x) => x.id === activeIdRef.current)
    const i = t?.stackIndex ?? 0
    const stack = t?.stack || []
    if (!t || i >= stack.length - 1 || !stack[i + 1]) return
    void go(t.id, stack[i + 1], 'stack')
  }

  function settleConfirm(ok: boolean) {
    confirmWait.current?.resolve(ok)
    confirmWait.current = null
    setPendingConfirm(null)
  }

  function requestConfirm(message: string) {
    confirmWait.current?.resolve(false)
    return new Promise<boolean>((resolve) => {
      confirmWait.current = { resolve }
      setPendingConfirm(message)
      setAgentLabel(message)
      window.setTimeout(() => {
        if (confirmWait.current?.resolve === resolve) settleConfirm(false)
      }, 45000)
    })
  }

  async function readLivePage() {
    const live = tabLive.current
    if (live.url.startsWith('tomato://')) {
      return { url: live.url, title: 'New tab', text: 'User is on the Tomato start page.' }
    }
    const host = hostname(live.url)
    if (settingsRef.current.excludedHosts.some((h) => host.includes(h))) {
      return { url: live.url, title: live.title, text: 'This host is excluded from companion access in Settings.' }
    }
    const shown = readerRef.current
    if (shown && shown.url === live.url && shown.text.length > 40 && !isPlaceholderText(shown.text)) {
      cache.current.set(live.url, shown.text.slice(0, 14000))
      return { url: live.url, title: live.title, text: shown.text.slice(0, 14000) }
    }
    let liveText = (await frameInnerText(pageFrameRef.current)).replace(/\s+/g, ' ').trim()
    if (liveText.length < 40) {
      await wait(700)
      liveText = (await frameInnerText(pageFrameRef.current)).replace(/\s+/g, ' ').trim()
    }
    const usable = liveText.length > 40 && !isPlaceholderText(liveText) ? liveText : ''
    if (usable) {
      cache.current.set(live.url, usable.slice(0, 14000))
      return { url: live.url, title: live.title, text: usable.slice(0, 14000) }
    }
    const cached = cache.current.get(live.url)
    if (cached && !isPlaceholderText(cached)) return { url: live.url, title: live.title, text: cached }
    const page = await fetchReadable(live.url)
    cache.current.set(live.url, page.text)
    if (page.title && page.title !== live.title) {
      updateTab(live.id, { title: page.title })
      tabLive.current = { ...live, title: page.title }
    }
    return { url: live.url, title: page.title || live.title, text: page.text }
  }

  const controller: BrowserController = {
    getActiveTab: () => {
      const live = tabLive.current
      return { id: live.id, url: live.url, title: live.title, loading: false }
    },
    navigate: async (url) => {
      await go(tabLive.current.id || active.id, url)
    },
    openTab: async (url) => {
      const href = normalizeInput(url)
      const tab = { ...newTab(), url: href, title: hostname(href), stack: [href], stackIndex: 0 }
      tabLive.current = { id: tab.id, url: tab.url, title: tab.title }
      setTabs((prev) => [...prev, tab])
      setActiveId(tab.id)
      await go(tab.id, url)
    },
    readPage: async () => readLivePage(),
    readAllTabs: async () => {
      const out: { url: string; title: string; text: string }[] = []
      for (const tab of tabs) {
        if (tab.url.startsWith('tomato://')) continue
        const cached = cache.current.get(tab.url)
        if (cached) {
          out.push({ url: tab.url, title: tab.title, text: cached })
          continue
        }
        const page = await fetchReadable(tab.url)
        cache.current.set(tab.url, page.text)
        out.push({ url: tab.url, title: page.title || tab.title, text: page.text })
      }
      return out
    },
    saveArtifact: (kind, title, body) => {
      const item: Artifact = { id: uid('art'), kind, title, body, createdAt: Date.now() }
      const next = [item, ...store.artifacts()]
      store.saveArtifacts(next)
      setArtifacts(next)
    },
    playVisual: async (action) => {
      if (cancelled.current) return
      setVisual(action)
      if (action.label) setAgentLabel(action.label)
      scrollPageFrame(pageFrameRef.current, action.kind)
      const ms =
        action.kind === 'click'
          ? 520
          : action.kind === 'idle'
            ? 160
            : action.kind === 'scroll'
              ? 900
              : action.kind === 'think'
                ? 880
                : 780
      const end = Date.now() + ms
      while (Date.now() < end) {
        if (cancelled.current) return
        await new Promise((r) => setTimeout(r, 40))
      }
    },
    isCancelled: () => cancelled.current,
    agentMode: () => settingsRef.current.agentMode,
    planMode: () => settingsRef.current.planMode,
    isDesktop: () => desktop,
    requestConfirm,
    snapshot: async () => {
      const page = await readLivePage()
      const html = desktop || page.url.startsWith('tomato://') ? '' : await fetchHtml(page.url)
      const dom = await inspectFrame(pageFrameRef.current)
      const snap = snapshotFromPage(page, html, dom)
      lastSnap.current = snap
      return snap
    },
    click: async (needle) => {
      const live = tabLive.current
      const snap = lastSnap.current || snapshotFromPage(await readLivePage())
      const target = matchTarget(snap.targets, needle)
      if (!target) return { ok: false, detail: `No control matching “${needle}”.`, url: live.url }
      setVisual({ kind: 'click', x: target.x, y: target.y, label: target.name })
      setAgentLabel(`Click “${target.name}”`)
      await wait(420)
      if (cancelled.current) return { ok: false, detail: 'Stopped.', url: live.url }
      if (target.risky) {
        const ok = await requestConfirm(`Click “${target.name}”? That’s hard to undo.`)
        if (!ok) return { ok: false, detail: `Skipped “${target.name}”.`, url: live.url }
      }
      const dom = await clickFrame(pageFrameRef.current, target.name)
      if (dom.ok) {
        await wait(desktop ? 1100 : 700)
        const next = (await frameUrl(pageFrameRef.current)) || dom.href || live.url
        if (next && next !== live.url && !next.startsWith('tomato://')) {
          updateTab(live.id, { url: next, title: hostname(next), loading: false })
          touchLive(live.id, next, hostname(next))
          const page = await fetchReadable(next)
          cache.current.set(next, page.text)
          updateTab(live.id, { title: page.title })
          touchLive(live.id, next, page.title)
        }
        lastSnap.current = null
        return { ok: true, detail: `Clicked “${target.name}”.`, url: tabLive.current.url }
      }
      if (target.href) {
        await go(live.id || active.id, target.href)
        lastSnap.current = null
        return { ok: true, detail: `Opened “${target.name}” → ${target.href}`, url: target.href }
      }
      return {
        ok: false,
        detail: desktop
          ? `Could not click “${target.name}”.`
          : `Could not click inside this page from the web app. Open it as a link or use Tomato desktop.`,
        url: live.url,
      }
    },
    typeInto: async (needle, text) => {
      const live = tabLive.current
      const snap = lastSnap.current || snapshotFromPage(await readLivePage())
      const target = matchTarget(snap.targets.filter((t) => t.kind === 'input'), needle) || matchTarget(snap.targets, needle)
      setVisual({ kind: 'click', x: target?.x ?? 48, y: target?.y ?? 42, label: `Type into ${needle}` })
      setAgentLabel(`Typing into ${needle}`)
      await wait(360)
      const typed = await typeFrame(pageFrameRef.current, needle, text)
      if (typed.ok) return { ok: true, detail: `Typed into “${needle}”.`, url: live.url }
      return {
        ok: false,
        detail: desktop
          ? `No field matching “${needle}”.`
          : `Cannot type into cross-origin pages in the web app. Use Tomato desktop to fill forms on the live tab.`,
        url: live.url,
      }
    },
    scrollPage: async (amount) => {
      await scrollFrame(pageFrameRef.current, amount)
      scrollPageFrame(pageFrameRef.current, amount > 0 ? 'scroll' : 'look')
    },
  }

  async function ask(text: string) {
    const trimmed = text.trim()
    if (!trimmed || busy.current) return
    const learned = captureFeedback(trimmed, activeCompanion)
    if (learned) setMemory(store.memory())
    noteWork(trimmed)
    busy.current = true
    const skill = store.skills().find(
      (s) => trimmed.startsWith(`[tomato:skill=${s.id}]`) || stripSkillTag(trimmed) === s.prompt,
    )
    lastAsk.current = stripSkillTag(trimmed)
    const user: ChatMessage = {
      id: uid('m'),
      role: 'user',
      content: skill ? skill.name : /^\s*\[Routine:/.test(trimmed) ? trimmed.split('\n')[0].replace(/[[\]]/g, '') : stripSkillTag(trimmed),
    }
    const asst: ChatMessage = { id: uid('m'), role: 'assistant', content: '', steps: [] }
    setMessages((prev) => [...prev, user, asst])
    cancelled.current = false
    setRunning(true)
    setCompanionOpen(true)
    setVisual({ kind: 'look', x: 22, y: 18, label: 'Starting' })
    try {
      const final = await runAgent(trimmed, controller, (event) => {
        if (event.type === 'step') {
          setAgentLabel(event.step.label)
          setMessages((prev) =>
            prev.map((m) => (m.id === asst.id ? { ...m, steps: [...(m.steps || []), event.step] } : m)),
          )
        }
        if (event.type === 'step-update') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === asst.id
                ? {
                    ...m,
                    steps: (m.steps || []).map((s) => (s.id === event.id ? { ...s, ...event.patch } : s)),
                  }
                : m,
            ),
          )
        }
        if (event.type === 'visual') {
          setVisual(event.action)
          if (event.action.label) setAgentLabel(event.action.label)
        }
        if (event.type === 'text') {
          setMessages((prev) => prev.map((m) => (m.id === asst.id ? { ...m, content: event.text } : m)))
        }
      })
      setMessages((prev) => prev.map((m) => (m.id === asst.id ? { ...m, content: final } : m)))
      setMemory(store.memory())
      setSkills(store.skills())
      setArtifacts(store.artifacts())
      setPipeline(store.pipeline())
      setCompanions(store.companions())
      setRoutines(store.routines())
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Something went wrong'
      setMessages((prev) => prev.map((m) => (m.id === asst.id ? { ...m, content: detail } : m)))
    } finally {
      busy.current = false
      setRunning(false)
      setVisual(null)
      settleConfirm(false)
    }
  }

  askRef.current = (text: string) => ask(text)

  useEffect(() => {
    window.tomato?.onDownload?.((item) => {
      const row = {
        id: uid('dl'),
        name: item.name,
        url: item.url,
        state: (item.state === 'done' ? 'done' : item.state === 'failed' ? 'failed' : 'progress') as
          | 'done'
          | 'failed'
          | 'progress',
        path: item.path,
        updatedAt: Date.now(),
      }
      const next = [row, ...store.downloads()]
      store.saveDownloads(next)
      setDownloads(next)
    })
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      void checkDueWatches(store.watches()).then((next) => {
        store.saveWatches(next)
        const hit = next.find((w) => w.changed && w.enabled)
        if (hit && !busy.current) {
          store.saveWatches(next.map((w) => (w.id === hit.id ? { ...w, changed: false } : w)))
          void askRef.current(`[Watch: ${hit.title}]\n${hit.url} changed. Summarize what is new. Cite the page.`)
        }
      })
      if (busy.current) return
      const due = dueRoutines(
        store.routines().filter((r) => !r.companionId || r.companionId === store.activeCompanionId()),
      )
      const r = due[0]
      if (!r) return
      const next = store.routines().map((x) => (x.id === r.id ? { ...x, lastRunAt: Date.now() } : x))
      store.saveRoutines(next)
      setRoutines(next)
      void askRef.current(`[Routine: ${r.name}]\n${r.prompt}`)
    }, 20000)
    return () => window.clearInterval(id)
  }, [])

  function stopAgent() {
    cancelled.current = true
    settleConfirm(false)
    setRunning(false)
    setVisual(null)
  }

  const bookmarked = bookmarks.some((b) => b.url === active.url)

  return (
    <div className="relative flex h-screen flex-col bg-[#ece4db] text-ink">
      <TabBar
        desktop={desktop}
        tabs={tabs}
        activeId={active.id}
        onSelect={setActiveId}
        onClose={(id) => {
          setTabs((prev) => {
            const next = prev.filter((t) => t.id !== id)
            if (!next.length) {
              const t = newTab()
              setActiveId(t.id)
              return [t]
            }
            if (id === active.id) setActiveId(next[next.length - 1].id)
            return next
          })
        }}
        onNew={() => {
          const t = newTab()
          setTabs((prev) => [...prev, t])
          setActiveId(t.id)
        }}
      />
      <AddressBar
        url={active.url}
        loading={active.loading}
        bookmarked={bookmarked}
        companionOpen={companionOpen}
        companionName={companions.find((c) => c.id === activeCompanion)?.name || 'Ripe'}
        canBack={(active.stackIndex ?? 0) > 0}
        canForward={(active.stackIndex ?? 0) < (active.stack?.length || 1) - 1}
        onBack={goBack}
        onForward={goForward}
        onFind={() => setFindOpen(true)}
        onSubmit={(value) => void go(active.id, value)}
        onReload={() => void go(active.id, active.url)}
        onHome={() => void go(active.id, NEW_TAB)}
        onBookmark={() => setBookmarks(toggleBookmark(active))}
        onToggleCompanion={() => setCompanionOpen((v) => !v)}
        onSettings={() => setPanel('settings')}
        agentMode={settings.agentMode}
        planMode={settings.planMode}
        onAgentMode={() => {
          const next = { ...settings, agentMode: !settings.agentMode }
          setSettings(next)
          store.saveSettings(next)
        }}
        onPlanMode={() => {
          const next = { ...settings, planMode: !settings.planMode }
          setSettings(next)
          store.saveSettings(next)
        }}
      />
      <div className="relative flex min-h-0 flex-1">
        <div ref={pageFrameRef} className="relative min-w-0 flex-1">
          <PageView
            tab={active}
            desktop={desktop}
            history={history}
            bookmarks={bookmarks}
            skills={skillsForCompanion(activeCompanion, skills)}
            companionName={companions.find((c) => c.id === activeCompanion)?.name || 'Ripe'}
            findOpen={findOpen}
            findQuery={findQuery}
            onFindQuery={setFindQuery}
            onCloseFind={() => setFindOpen(false)}
            onNavigate={(url) => void go(active.id, url)}
            onAsk={(q) => void ask(q)}
            reader={reader}
            onToggleReader={async () => {
              if (reader) {
                setReader(null)
                return
              }
              const page = await controller.readPage()
              setReader({ url: page.url, text: page.text })
            }}
            onSparsePage={async () => {
              if (reader) return
              const page = await controller.readPage()
              if (page.text && page.text.length > 40) setReader({ url: page.url, text: page.text })
            }}
          />
          <AgentStage
            running={running}
            visual={visual}
            label={agentLabel}
            companionId={activeCompanion}
            companionName={companions.find((c) => c.id === activeCompanion)?.name || 'Ripe'}
            confirm={pendingConfirm}
            onApprove={() => settleConfirm(true)}
            onSkip={() => settleConfirm(false)}
            onStop={stopAgent}
            onChat={() => setCompanionOpen(true)}
            onTakeOver={stopAgent}
          />
        </div>
        {companionOpen && (
          <Companion
            messages={messages}
            running={running}
            visual={visual}
            skills={skillsForCompanion(activeCompanion, skills)}
            companionId={activeCompanion}
            companionName={companions.find((c) => c.id === activeCompanion)?.name || 'Ripe'}
            onAsk={(q) => void ask(q)}
            onOpenSkills={() => setPanel('skills')}
            onOpenMemory={() => setPanel('memory')}
            onOpen={(k) => setPanel(k)}
            onClear={() => setMessages([])}
            onSaveSkill={() => {
              const prompt = lastAsk.current.trim()
              if (!prompt) return
              const skill = {
                id: uid('skill'),
                name: prompt.slice(0, 40),
                description: 'Learned from a run',
                prompt,
                companionId: activeCompanion,
                learned: true,
              }
              const next = [skill, ...skills]
              setSkills(next)
              store.saveSkills(next)
            }}
          />
        )}
        {panel !== 'none' && (
          <SideDrawer
            kind={panel}
            skills={skills}
            memory={memory}
            settings={settings}
            companions={companions}
            activeCompanion={activeCompanion}
            connections={connections}
            routines={routines}
            artifacts={artifacts}
            pipeline={pipeline}
            transcripts={transcripts}
            history={history}
            onClose={() => setPanel('none')}
            onSkills={(next) => {
              setSkills(next)
              store.saveSkills(next)
            }}
            onMemory={(next) => {
              setMemory(next)
              store.saveMemory(next)
            }}
            onSettings={(next) => {
              setSettings(next)
              store.saveSettings(next)
            }}
            onCompanions={(next) => {
              setCompanions(next)
              store.saveCompanions(next)
            }}
            onSelectCompanion={(id) => {
              store.saveMessages(activeCompanion, messages)
              setActiveCompanion(id)
              store.saveActiveCompanion(id)
              setMessages(store.messages(id))
            }}
            onConnections={(next) => {
              setConnections(next)
              store.saveConnections(next)
            }}
            onRoutines={(next) => {
              setRoutines(next)
              store.saveRoutines(next)
            }}
            onPipeline={(next) => {
              setPipeline(next)
              store.savePipeline(next)
            }}
            onTranscripts={(next) => {
              setTranscripts(next)
              store.saveTranscripts(next)
            }}
            onRunSkill={(skill) => {
              setPanel('none')
              void ask(tagSkillAsk(skill.id, skill.prompt))
            }}
            onRunPrompt={(p) => {
              setPanel('none')
              void ask(p)
            }}
            onOpenUrl={(url) => {
              setPanel('none')
              void go(active.id, url)
            }}
            onImportBookmarks={(items) => {
              const next = [
                ...items.map((b) => ({ id: uid('bm'), url: b.url, title: b.title })),
                ...store.bookmarks(),
              ]
              store.saveBookmarks(next)
              setBookmarks(next)
            }}
            downloads={downloads}
            vault={vault}
            onVault={(next) => {
              setVault(next)
              store.saveVault(next)
            }}
          />
        )}
        {showOnboard && (
          <Onboarding
            onDone={() => {
              setShowOnboard(false)
              const id = store.activeCompanionId()
              setActiveCompanion(id)
              setMessages(store.messages(id))
              setMemory(store.memory())
            }}
          />
        )}
      </div>
    </div>
  )
}

function TabBar({
  desktop,
  tabs,
  activeId,
  onSelect,
  onClose,
  onNew,
}: {
  desktop: boolean
  tabs: Tab[]
  activeId: string
  onSelect: (id: string) => void
  onClose: (id: string) => void
  onNew: () => void
}) {
  return (
    <div className={cn('chrome-drag flex h-11 items-end gap-1 bg-[#dccfc3] px-2', desktop && 'pl-20')}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onSelect(tab.id)}
          className={cn(
            'chrome-no-drag group relative flex h-9 max-w-[220px] flex-1 items-center gap-2 rounded-t-lg px-3 text-left text-[12px]',
            tab.id === activeId ? 'bg-[#ece4db]' : 'bg-[#d3c4b6] text-ink-soft hover:bg-[#dbcfc3]',
          )}
        >
          <span className="min-w-0 flex-1 truncate">{tab.title}</span>
          <span
            role="button"
            tabIndex={0}
            className="rounded p-0.5 opacity-0 hover:bg-black/10 group-hover:opacity-100"
            onClick={(e) => {
              e.stopPropagation()
              onClose(tab.id)
            }}
          >
            <X size={12} />
          </span>
        </button>
      ))}
      <button type="button" onClick={onNew} className="chrome-no-drag mb-1 rounded-md p-1.5 text-ink-soft hover:bg-black/5">
        <Plus size={14} />
      </button>
    </div>
  )
}

function AddressBar({
  url,
  loading,
  bookmarked,
  companionOpen,
  companionName,
  canBack,
  canForward,
  onBack,
  onForward,
  onFind,
  onSubmit,
  onReload,
  onHome,
  onBookmark,
  onToggleCompanion,
  onSettings,
  agentMode,
  planMode,
  onAgentMode,
  onPlanMode,
}: {
  url: string
  loading: boolean
  bookmarked: boolean
  companionOpen: boolean
  companionName: string
  canBack: boolean
  canForward: boolean
  onBack: () => void
  onForward: () => void
  onFind: () => void
  onSubmit: (value: string) => void
  onReload: () => void
  onHome: () => void
  onBookmark: () => void
  onToggleCompanion: () => void
  onSettings: () => void
  agentMode: boolean
  planMode: boolean
  onAgentMode: () => void
  onPlanMode: () => void
}) {
  const [value, setValue] = useState(displayUrl(url))
  useEffect(() => setValue(displayUrl(url)), [url])

  function submit(e: FormEvent) {
    e.preventDefault()
    onSubmit(value)
  }

  return (
    <div className="flex items-center gap-2 border-b border-line bg-[#ece4db] px-3 py-2">
      <button type="button" onClick={onBack} disabled={!canBack} className="rounded-md p-1.5 text-ink-soft hover:bg-black/5 disabled:opacity-30" aria-label="Back">
        <ArrowLeft size={15} />
      </button>
      <button type="button" onClick={onForward} disabled={!canForward} className="rounded-md p-1.5 text-ink-soft hover:bg-black/5 disabled:opacity-30" aria-label="Forward">
        <ArrowRight size={15} />
      </button>
      <button type="button" onClick={onReload} className="rounded-md p-1.5 text-ink-soft hover:bg-black/5" aria-label="Reload">
        {loading ? <Loader2 size={15} className="animate-spin" /> : <RotateCw size={15} />}
      </button>
      <form onSubmit={submit} className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5">
        <button type="button" onClick={onHome} className="text-ink-soft" aria-label="Home">
          <TomatoMark size={14} />
        </button>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search DuckDuckGo or enter a URL"
          className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
        />
        <button type="button" onClick={onFind} className="text-ink-soft" aria-label="Find">
          Find
        </button>
        <button type="button" onClick={onBookmark} className="text-ink-soft" aria-label="Bookmark">
          {bookmarked ? <BookmarkCheck size={14} className="text-tomato" /> : <Bookmark size={14} />}
        </button>
      </form>
      <button type="button" onClick={onSettings} className="rounded-md p-1.5 text-ink-soft hover:bg-black/5" aria-label="Settings">
        <Settings size={15} />
      </button>
      <button
        type="button"
        onClick={onAgentMode}
        className={cn(
          'rounded-full px-3 py-1.5 text-[11px] font-semibold',
          agentMode ? 'bg-tomato/15 text-tomato-dark' : 'bg-black/5 text-ink-soft',
        )}
      >
        Agent {agentMode ? 'on' : 'off'}
      </button>
      <button
        type="button"
        onClick={onPlanMode}
        className={cn(
          'rounded-full px-3 py-1.5 text-[11px] font-semibold',
          planMode ? 'bg-tomato/15 text-tomato-dark' : 'bg-black/5 text-ink-soft',
        )}
      >
        Plan {planMode ? 'on' : 'off'}
      </button>
      <button
        type="button"
        onClick={onToggleCompanion}
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold',
          companionOpen ? 'bg-ink text-cream' : 'bg-tomato text-white',
        )}
      >
        <Sparkles size={13} /> {companionName}
      </button>
    </div>
  )
}

function PageView({
  tab,
  desktop,
  history,
  bookmarks,
  skills,
  companionName,
  findOpen,
  findQuery,
  onFindQuery,
  onCloseFind,
  onNavigate,
  onAsk,
  reader,
  onToggleReader,
  onSparsePage,
}: {
  tab: Tab
  desktop: boolean
  history: { url: string; title: string; visitedAt: number }[]
  bookmarks: BookmarkT[]
  skills: Skill[]
  companionName: string
  findOpen: boolean
  findQuery: string
  onFindQuery: (q: string) => void
  onCloseFind: () => void
  onNavigate: (url: string) => void
  onAsk: (q: string) => void
  reader: { url: string; text: string } | null
  onToggleReader: () => void
  onSparsePage: () => void
}) {
  useEffect(() => {
    if (!findOpen || !desktop) return
    const web = document.querySelector('webview') as
      | { findInPage?: (q: string) => void; stopFindInPage?: (a: string) => void }
      | null
    if (findQuery) web?.findInPage?.(findQuery)
    else web?.stopFindInPage?.('clearSelection')
  }, [findOpen, findQuery, desktop, tab.url])

  if (tab.url.startsWith('tomato://')) {
    return (
      <NewTab
        history={history}
        bookmarks={bookmarks}
        skills={skills}
        companionName={companionName}
        onNavigate={onNavigate}
        onAsk={onAsk}
      />
    )
  }

  return (
    <div className="relative h-full bg-white">
      {findOpen && (
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1 text-[12px]">
          <input
            autoFocus
            value={findQuery}
            onChange={(e) => onFindQuery(e.target.value)}
            placeholder="Find in page"
            className="w-40 bg-transparent outline-none"
            onKeyDown={(e) => {
              if (e.key === 'Escape') onCloseFind()
            }}
          />
          <button type="button" onClick={onCloseFind} className="text-ink-soft">
            Close
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => void onToggleReader()}
        className="absolute right-3 top-3 z-10 rounded-full border border-line bg-paper/95 px-3 py-1 text-[11px] font-semibold shadow-sm"
      >
        {reader ? 'Live view' : 'Reader'}
      </button>
      {reader ? (
        <article className="h-full overflow-auto bg-paper px-8 py-10">
          <p className="text-xs text-ink-soft">{reader.url}</p>
          <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed">{reader.text}</pre>
        </article>
      ) : (
        <LivePage
          url={tab.url}
          title={tab.title}
          desktop={desktop}
          onNavigate={onNavigate}
          onSparse={onSparsePage}
        />
      )}
    </div>
  )
}

function NewTab({
  history,
  bookmarks,
  skills,
  companionName,
  onNavigate,
  onAsk,
}: {
  history: { url: string; title: string }[]
  bookmarks: BookmarkT[]
  skills: Skill[]
  companionName: string
  onNavigate: (url: string) => void
  onAsk: (q: string) => void
}) {
  const [q, setQ] = useState('')
  const recents = useMemo(() => history.slice(0, 6), [history])

  return (
    <div className="grid-fade flex h-full items-start justify-center overflow-auto px-6 py-16">
      <div className="w-full max-w-2xl">
        <div className="flex items-center gap-3">
          <TomatoMark size={36} />
          <div>
            <div className="text-sm text-ink-soft">{timeOfDay()}</div>
            <h1 className="font-display text-4xl">What should {companionName} work on?</h1>
          </div>
        </div>
        <form
          className="mt-8 flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-3 shadow-sm"
          onSubmit={(e) => {
            e.preventDefault()
            if (q.trim()) onNavigate(q)
          }}
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search or paste a URL — then ask ${companionName} about the page`}
            className="flex-1 bg-transparent text-[15px] outline-none"
          />
        </form>
        <div className="mt-6 flex flex-wrap gap-2">
          {skills.slice(0, 6).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onAsk(tagSkillAsk(s.id, s.prompt))}
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-[12px] hover:border-ink/30"
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            ['example.com', 'https://example.com'],
            ['Wikipedia', 'https://en.wikipedia.org/wiki/Web_browser'],
            ['HN', 'https://news.ycombinator.com'],
          ].map(([label, href]) => (
            <button
              key={href}
              type="button"
              onClick={() => onNavigate(href)}
              className="rounded-full bg-ink px-3 py-1.5 text-[12px] font-medium text-cream hover:bg-night"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Recent</h2>
            <ul className="mt-3 space-y-1">
              {recents.length === 0 && <li className="text-sm text-ink-soft">Pages you open will land here.</li>}
              {recents.map((h) => (
                <li key={h.url}>
                  <button type="button" onClick={() => onNavigate(h.url)} className="truncate text-sm hover:text-tomato-dark">
                    {h.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Bookmarks</h2>
            <ul className="mt-3 space-y-1">
              {bookmarks.length === 0 && <li className="text-sm text-ink-soft">Star a page from the address bar.</li>}
              {bookmarks.slice(0, 6).map((b) => (
                <li key={b.url}>
                  <button type="button" onClick={() => onNavigate(b.url)} className="truncate text-sm hover:text-tomato-dark">
                    {b.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

function Companion({
  messages,
  running,
  visual,
  skills,
  companionId,
  companionName,
  onAsk,
  onOpenSkills,
  onOpenMemory,
  onOpen,
  onClear,
  onSaveSkill,
}: {
  messages: ChatMessage[]
  running: boolean
  visual: VisualAction | null
  skills: Skill[]
  companionId: string
  companionName: string
  onAsk: (q: string) => void
  onOpenSkills: () => void
  onOpenMemory: () => void
  onOpen: (k: PanelKind) => void
  onClear: () => void
  onSaveSkill: () => void
}) {
  const [input, setInput] = useState('')
  const [listening, setListening] = useState(false)
  const rec = useRef<SpeechRecognition | null>(null)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, running])

  const book = playbookFor({ id: companionId, name: companionName, role: '', brief: '' })

  function resolveAsk(raw: string) {
    const m = raw.trim().match(/^\/([a-z0-9_-]+)\s*([\s\S]*)/i)
    if (!m) return raw
    const key = m[1].toLowerCase().replace(/-/g, '')
    const skill = skills.find(
      (s) => s.id.toLowerCase() === m[1].toLowerCase() || s.name.toLowerCase().replace(/\s+/g, '') === key,
    )
    if (!skill) return raw
    return tagSkillAsk(skill.id, m[2].trim() ? `${skill.prompt}\n\n${m[2].trim()}` : skill.prompt)
  }

  return (
    <aside className="flex w-[400px] shrink-0 flex-col border-l border-line bg-paper">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <CompanionPortrait
          who={companionId}
          pose={running ? visual?.kind || 'look' : 'idle'}
          className="h-12 w-12 shrink-0"
          alt={companionName}
        />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold">{companionName}</div>
          <div className="text-[11px] text-ink-soft">Works this tab · Cmd/Ctrl+E · asks before irreversible actions</div>
        </div>
        <button type="button" onClick={() => onOpen('companions')} className="rounded-md p-1.5 text-ink-soft hover:bg-black/5" aria-label="Companions">
          <Users size={15} />
        </button>
        <button type="button" onClick={onOpenMemory} className="rounded-md p-1.5 text-ink-soft hover:bg-black/5" aria-label="Memory">
          <Brain size={15} />
        </button>
        <button type="button" onClick={onOpenSkills} className="rounded-md p-1.5 text-ink-soft hover:bg-black/5" aria-label="Skills">
          <Sparkles size={15} />
        </button>
        <button type="button" onClick={() => onOpen('meetings')} className="rounded-md p-1.5 text-ink-soft hover:bg-black/5" aria-label="Meetings">
          <Mic size={15} />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="rounded-2xl bg-cream p-4 text-[13px] leading-relaxed text-ink">
            <p className="font-semibold">{book.voice}</p>
            <p className="mt-2 text-ink-soft">
              Open a page, then tell {companionName} what to do — in plain language. Same loop as an agentic browser:
              read the tab, act, ask before anything hard to undo. Try “Hi, I’m new here. What can you help me with?”
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {book.starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onAsk(s)}
                  className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-medium hover:bg-line"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id}>
            {m.role === 'user' ? (
              <div className="ml-8 rounded-2xl bg-cream px-3.5 py-2.5 text-[13px] leading-relaxed">{m.content}</div>
            ) : (
              <article className="overflow-hidden rounded-2xl border border-line bg-paper shadow-[0_8px_24px_rgb(28_20_18_/0.04)]">
                {!!m.steps?.length && (
                  <div className="space-y-1 border-b border-line bg-cream/70 px-3 py-2.5">
                    {m.steps.map((s) => (
                      <StepRow key={s.id} step={s} />
                    ))}
                  </div>
                )}
                {m.content && (
                  <div className="px-3.5 py-3.5">
                    <ResultBody text={m.content} />
                  </div>
                )}
              </article>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form
        className="border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault()
          onAsk(resolveAsk(input))
          setInput('')
        }}
      >
        <div className="mb-2 flex flex-wrap gap-1.5">
          {skills.slice(0, 6).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onAsk(tagSkillAsk(s.id, s.prompt))}
              disabled={running}
              className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-line disabled:opacity-40"
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="flex items-end gap-2 rounded-2xl border border-line bg-cream px-3 py-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                onAsk(resolveAsk(input))
                setInput('')
              }
            }}
            rows={2}
            placeholder={`Ask ${companionName}… or /extract`}
            className="max-h-28 flex-1 resize-none bg-transparent text-[13px] outline-none"
          />
          <button
            type="button"
            className={cn('rounded-full p-1.5', listening ? 'bg-tomato text-white' : 'text-ink-soft')}
            aria-label="Voice"
            onClick={() => {
              const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
              if (!Ctor) return
              if (listening) {
                rec.current?.stop()
                setListening(false)
                return
              }
              const r = new Ctor()
              r.continuous = false
              r.interimResults = true
              r.onresult = (e: SpeechRecognitionEvent) => {
                let t = ''
                for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript
                setInput(t)
              }
              rec.current = r
              r.start()
              setListening(true)
            }}
          >
            <Mic size={14} />
          </button>
          <button
            type="submit"
            disabled={running || !input.trim()}
            className="rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-cream disabled:opacity-40"
          >
            Send
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-ink-soft">
          <button type="button" onClick={onClear} className="hover:text-ink">
            Clear thread
          </button>
          <button type="button" onClick={onSaveSkill} className="hover:text-ink">
            Save as skill
          </button>
          <button type="button" onClick={() => onOpen('routines')} className="hover:text-ink">
            Routines
          </button>
          <button type="button" onClick={() => onOpen('connections')} className="hover:text-ink">
            Connections
          </button>
          <button type="button" onClick={() => onOpen('pipeline')} className="hover:text-ink">
            Pipeline
          </button>
          <button type="button" onClick={() => onOpen('artifacts')} className="hover:text-ink">
            Artifacts
          </button>
          <button type="button" onClick={() => onOpen('history')} className="hover:text-ink">
            History
          </button>
          <button type="button" onClick={() => onOpen('files')} className="hover:text-ink">
            Files
          </button>
          <button type="button" onClick={() => onOpen('downloads')} className="hover:text-ink">
            Downloads
          </button>
          <button type="button" onClick={() => onOpen('passwords')} className="hover:text-ink">
            Passwords
          </button>
          <button type="button" onClick={() => onOpen('import')} className="hover:text-ink">
            Import
          </button>
        </div>
      </form>
    </aside>
  )
}

function StepRow({ step }: { step: AgentStep }) {
  return (
    <div className="flex items-center gap-2 text-[11px] text-ink-soft">
      {step.status === 'running' ? (
        <Loader2 size={11} className="animate-spin text-tomato" />
      ) : step.status === 'error' ? (
        <span className="size-1.5 rounded-full bg-tomato" />
      ) : (
        <span className="size-1.5 rounded-full bg-vine" />
      )}
      <span className="min-w-0 truncate">{step.label}</span>
    </div>
  )
}

function SideDrawer({
  kind,
  skills,
  memory,
  settings,
  companions,
  activeCompanion,
  connections,
  routines,
  artifacts,
  pipeline,
  transcripts,
  history,
  onClose,
  onSkills,
  onMemory,
  onSettings,
  onCompanions,
  onSelectCompanion,
  onConnections,
  onRoutines,
  onPipeline,
  onTranscripts,
  onRunSkill,
  onRunPrompt,
  onOpenUrl,
  onImportBookmarks,
  downloads,
  vault,
  onVault,
}: {
  kind: PanelKind
  skills: Skill[]
  memory: MemoryItem[]
  settings: SettingsT
  companions: Companion[]
  activeCompanion: string
  connections: Connection[]
  routines: Routine[]
  artifacts: Artifact[]
  pipeline: PipelineRecord[]
  transcripts: Transcript[]
  history: { url: string; title: string }[]
  onClose: () => void
  onSkills: (s: Skill[]) => void
  onMemory: (m: MemoryItem[]) => void
  onSettings: (s: SettingsT) => void
  onCompanions: (c: Companion[]) => void
  onSelectCompanion: (id: string) => void
  onConnections: (c: Connection[]) => void
  onRoutines: (r: Routine[]) => void
  onPipeline: (p: PipelineRecord[]) => void
  onTranscripts: (t: Transcript[]) => void
  onRunSkill: (s: Skill) => void
  onRunPrompt: (p: string) => void
  onOpenUrl: (url: string) => void
  onImportBookmarks: (items: { url: string; title: string }[]) => void
  downloads: import('../lib/types').DownloadItem[]
  vault: import('../lib/types').VaultItem[]
  onVault: (v: import('../lib/types').VaultItem[]) => void
}) {
  return (
    <div className="absolute inset-y-0 right-0 z-20 flex w-[380px] flex-col border-l border-line bg-paper shadow-2xl">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold capitalize">{kind}</h2>
        <button type="button" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <div className="flex-1 overflow-auto p-4">
        {kind === 'skills' && <SkillsEditor skills={skills} onChange={onSkills} onRun={onRunSkill} />}
        {kind === 'memory' && <MemoryEditor memory={memory} onChange={onMemory} />}
        {kind === 'settings' && <SettingsForm settings={settings} onChange={onSettings} />}
        {kind === 'companions' && (
          <CompanionsEditor companions={companions} activeId={activeCompanion} onChange={onCompanions} onSelect={onSelectCompanion} />
        )}
        {kind === 'connections' && <ConnectionsEditor connections={connections} onChange={onConnections} />}
        {kind === 'routines' && <RoutinesEditor routines={routines} onChange={onRoutines} onRun={onRunPrompt} />}
        {kind === 'pipeline' && <PipelinePanel pipeline={pipeline} onChange={onPipeline} onAsk={onRunPrompt} />}
        {kind === 'artifacts' && <ArtifactsList artifacts={artifacts} />}
        {kind === 'meetings' && <MeetingsPanel transcripts={transcripts} onChange={onTranscripts} onAsk={onRunPrompt} />}
        {kind === 'import' && <ImportPanel onBookmarks={onImportBookmarks} />}
        {kind === 'history' && <HistoryPanel history={history} onOpen={onOpenUrl} />}
        {kind === 'files' && <FilesIDE memory={memory} skills={skills} onMemory={onMemory} onSkills={onSkills} />}
        {kind === 'downloads' && (
          <DownloadsPanel downloads={downloads} onOpen={(p) => void window.tomato?.showInFolder?.(p)} />
        )}
        {kind === 'passwords' && <VaultEditor vault={vault} onChange={onVault} />}
      </div>
    </div>
  )
}

function SkillsEditor({
  skills,
  onChange,
  onRun,
}: {
  skills: Skill[]
  onChange: (s: Skill[]) => void
  onRun: (s: Skill) => void
}) {
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">Skills are prompts Ripe can rerun. They live on this device.</p>
      {skills.map((s) => (
        <div key={s.id} className="rounded-2xl border border-line p-3">
          <input
            value={s.name}
            onChange={(e) => onChange(skills.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)))}
            className="w-full bg-transparent text-sm font-semibold outline-none"
          />
          {s.learned && <div className="text-[10px] uppercase tracking-wider text-ink-soft">Learned</div>}
          <textarea
            value={s.prompt}
            onChange={(e) => onChange(skills.map((x) => (x.id === s.id ? { ...x, prompt: e.target.value } : x)))}
            className="mt-2 h-24 w-full resize-none rounded-lg bg-cream p-2 text-[12px] outline-none"
          />
          <button type="button" onClick={() => onRun(s)} className="mt-2 text-[12px] font-semibold text-tomato-dark">
            Run on this page
          </button>
        </div>
      ))}
      <button
        type="button"
        className="text-[12px] font-semibold"
        onClick={() =>
          onChange([
            ...skills,
            { id: uid('skill'), name: 'New skill', description: '', prompt: 'Do this on the current page:', companionId: store.activeCompanionId(), learned: true },
          ])
        }
      >
        + New skill
      </button>
      <button type="button" className="ml-3 text-[12px] text-ink-soft" onClick={() => onChange(DEFAULT_SKILLS)}>
        Reset defaults
      </button>
    </div>
  )
}

function MemoryEditor({ memory, onChange }: { memory: MemoryItem[]; onChange: (m: MemoryItem[]) => void }) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">A folder of markdown-style notes you can edit: preferences, people, projects, company, style.</p>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="What should Ripe remember?" className="h-24 w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <button
        type="button"
        className="rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-cream"
        onClick={() => {
          if (!title.trim() || !body.trim()) return
          onChange([{ id: uid('mem'), title, body, updatedAt: Date.now(), companionId: store.activeCompanionId() }, ...memory])
          setTitle('')
          setBody('')
        }}
      >
        Save note
      </button>
      {memory
        .filter((m) => !m.companionId || m.companionId === store.activeCompanionId())
        .map((m) => (
        <div key={m.id} className="rounded-2xl border border-line p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="text-sm font-semibold">{m.title}</div>
            {m.path && <div className="text-[10px] text-ink-soft">{m.path}</div>}
            <button type="button" className="text-[11px] text-ink-soft" onClick={() => onChange(memory.filter((x) => x.id !== m.id))}>
              Delete
            </button>
          </div>
          <p className="mt-1 text-[12px] text-ink-soft">{m.body}</p>
        </div>
      ))}
    </div>
  )
}

function SettingsForm({ settings, onChange }: { settings: SettingsT; onChange: (s: SettingsT) => void }) {
  return (
    <div className="space-y-3 text-sm">
      <p className="text-[12px] text-ink-soft">
        Keys stay in local storage. Ripe talks to your provider directly from this device.
      </p>
      <label className="block text-[12px] font-medium">Provider</label>
      <select
        value={settings.provider}
        onChange={(e) => onChange({ ...settings, provider: e.target.value as SettingsT['provider'] })}
        className="w-full rounded-lg border border-line bg-paper px-3 py-2"
      >
        <option value="openai">OpenAI</option>
        <option value="anthropic">Anthropic</option>
        <option value="openrouter">OpenRouter</option>
        <option value="custom">Custom OpenAI-compatible</option>
      </select>
      <label className="block text-[12px] font-medium">Model</label>
      <input
        value={settings.model}
        onChange={(e) => onChange({ ...settings, model: e.target.value })}
        className="w-full rounded-lg border border-line px-3 py-2"
      />
      {settings.provider === 'custom' && (
        <>
          <label className="block text-[12px] font-medium">Base URL</label>
          <input
            value={settings.baseUrl}
            onChange={(e) => onChange({ ...settings, baseUrl: e.target.value })}
            placeholder="https://api.example.com/v1"
            className="w-full rounded-lg border border-line px-3 py-2"
          />
        </>
      )}
      <label className="block text-[12px] font-medium">API key</label>
      <input
        type="password"
        value={settings.apiKey}
        onChange={(e) => onChange({ ...settings, apiKey: e.target.value })}
        placeholder="sk-…"
        className="w-full rounded-lg border border-line px-3 py-2"
      />
      <label className="block text-[12px] font-medium">Exclude hosts from Ripe</label>
      <input
        value={settings.excludedHosts.join(', ')}
        onChange={(e) =>
          onChange({
            ...settings,
            excludedHosts: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
          })
        }
        className="w-full rounded-lg border border-line px-3 py-2"
      />
      <p className="text-[11px] text-ink-soft">Agent mode: {settings.agentMode ? 'on' : 'off'} (toggle in the chrome).</p>
    </div>
  )
}

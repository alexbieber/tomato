import { useEffect, useRef, useState } from 'react'
import { uid } from '../lib/cn'
import { store } from '../lib/storage'
import type { Artifact, Companion, Connection, DownloadItem, McpServer, MemoryItem, PipelineRecord, Routine, Skill, Transcript, VaultItem, WatchItem } from '../lib/types'
import { CompanionPortrait } from '../characters/CompanionView'

export type PanelKind =
  | 'none'
  | 'skills'
  | 'memory'
  | 'settings'
  | 'routines'
  | 'connections'
  | 'companions'
  | 'history'
  | 'meetings'
  | 'artifacts'
  | 'import'
  | 'files'
  | 'downloads'
  | 'passwords'
  | 'pipeline'

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [role, setRole] = useState('Operator')
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-night/50 p-6">
      <div className="w-full max-w-lg rounded-3xl bg-paper p-8 shadow-2xl">
        <h2 className="font-display text-3xl">Meet Ripe.</h2>
        <CompanionPortrait who="ripe" pose="idle" className="mx-auto mt-4 h-32 w-32" alt="Ripe" />
        <p className="mt-3 text-sm text-ink-soft">
          Tomato is a browser. Log into LinkedIn, Gmail, or HubSpot yourself in this window — your companion uses the tab. We never
          ask for your password. Approve before Send or Connect.
        </p>
        <label className="mt-5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">Your role</label>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm">
          {['Operator', 'Sales', 'Talent', 'Marketing', 'Founder', 'Research'].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <button
          type="button"
          className="mt-6 w-full rounded-full bg-ink py-3 text-sm font-semibold text-cream"
          onClick={() => {
            const companionId =
              role === 'Sales' ? 'vine' : role === 'Talent' ? 'harvest' : role === 'Founder' ? 'canopy' : role === 'Research' || role === 'Marketing' ? 'shade' : 'ripe'
            store.saveActiveCompanion(companionId)
            store.saveMemory([
              {
                id: uid('mem'),
                title: 'Role',
                body: `User works as ${role}. Prefer briefs over essays. Ask before send.`,
                updatedAt: Date.now(),
                path: 'preferences.md',
              },
              ...(role === 'Sales' || role === 'Talent'
                ? [
                    {
                      id: uid('mem'),
                      title: 'ICP',
                      body: 'Fill this: who we sell/hire for, stage, geo, disqualifiers.',
                      updatedAt: Date.now(),
                      path: 'icp.md',
                    },
                  ]
                : []),
              ...store.memory(),
            ])
            store.markOnboarded()
            onDone()
          }}
        >
          Start browsing
        </button>
        <p className="mt-3 text-center text-[11px] text-ink-soft">You can import bookmarks and connect apps from the sidebar later.</p>
      </div>
    </div>
  )
}

export function CompanionsEditor({
  companions,
  activeId,
  onChange,
  onSelect,
}: {
  companions: Companion[]
  activeId: string
  onChange: (c: Companion[]) => void
  onSelect: (id: string) => void
}) {
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">
        Six roles, like an agentic browser roster: Ripe (general), Vine (sales), Harvest (talent), Pulp (extract), Canopy
        (ops), Shade (competition). Each has its own thread, memory, and skills.
      </p>
      {companions.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onSelect(c.id)}
          className={`w-full rounded-2xl border p-3 text-left ${c.id === activeId ? 'border-ink bg-cream' : 'border-line'}`}
        >
          <div className="flex items-start gap-3">
            <CompanionPortrait who={c.id} pose={c.id === activeId ? 'look' : 'idle'} className="h-14 w-14 shrink-0" alt={c.name} />
            <div>
              <div className="text-sm font-semibold">{c.name}</div>
              <div className="text-[11px] text-ink-soft">{c.role}</div>
              <p className="mt-1 text-[12px] text-ink-soft">{c.brief}</p>
            </div>
          </div>
        </button>
      ))}
      <button
        type="button"
        className="text-[12px] font-semibold"
        onClick={() =>
          onChange([
            ...companions,
            { id: uid('co'), name: 'New companion', role: 'Custom', brief: 'Describe the job this companion owns.' },
          ])
        }
      >
        + New companion
      </button>
    </div>
  )
}

export function ConnectionsEditor({
  connections,
  onChange,
}: {
  connections: Connection[]
  onChange: (c: Connection[]) => void
}) {
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">
        Two kinds. <strong>Live session</strong> means the desktop tab you logged into. <strong>Local log</strong> means
        Tomato saves an artifact in that app’s shape. Neither is OAuth — Tomato never sends or writes to their API.
      </p>
      {connections.map((c) => (
        <div key={c.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3">
          <div>
            <div className="text-sm font-semibold">{c.name}</div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">
              {c.mode === 'session' ? 'Live session' : 'Local log'}
            </div>
            <div className="text-[11px] text-ink-soft">{c.blurb}</div>
          </div>
          <button
            type="button"
            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${c.connected ? 'bg-vine text-white' : 'bg-cream'}`}
            onClick={() => onChange(connections.map((x) => (x.id === c.id ? { ...x, connected: !x.connected } : x)))}
          >
            {c.connected ? 'Connected' : 'Connect'}
          </button>
        </div>
      ))}
      <McpSlot />
    </div>
  )
}

function McpSlot() {
  const [mcp, setMcp] = useState(() => store.mcp())
  return (
    <McpEditor
      mcp={mcp}
      onChange={(next) => {
        setMcp(next)
        store.saveMcp(next)
      }}
    />
  )
}

export function RoutinesEditor({
  routines,
  onChange,
  onRun,
}: {
  routines: Routine[]
  onChange: (r: Routine[]) => void
  onRun: (prompt: string) => void
}) {
  const [name, setName] = useState('Morning brief')
  const [cadence, setCadence] = useState('Weekdays 8:00')
  const [prompt, setPrompt] = useState('Prep my day from calendar, mail, and open tabs. Bullets with links.')
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">
        A routine is a skill on a schedule. Tomato runs it in this window when the cadence hits — it will not fire in a closed tab.
      </p>
      <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <input value={cadence} onChange={(e) => setCadence(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} className="h-20 w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <button
        type="button"
        className="rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-cream"
        onClick={() => {
          const days = cadence.match(/in\s+(\d+)\s+days?/i)
          onChange([
            {
              id: uid('rt'),
              name,
              cadence,
              skillId: '',
              prompt,
              enabled: true,
              lastRunAt: days ? undefined : Date.now(),
              runAt: days ? Date.now() + Number(days[1]) * 24 * 60 * 60 * 1000 : undefined,
              companionId: store.activeCompanionId(),
            },
            ...routines,
          ])
        }}
      >
        Save routine
      </button>
      {routines.map((r) => (
        <div key={r.id} className="rounded-2xl border border-line p-3">
          <div className="text-sm font-semibold">{r.name}</div>
          <div className="text-[11px] text-ink-soft">
            {r.cadence}
            {r.enabled ? ' · on' : ' · paused'}
            {r.runAt ? ` · due ${new Date(r.runAt).toLocaleString()}` : ''}
            {r.lastRunAt ? ` · last ${new Date(r.lastRunAt).toLocaleString()}` : ''}
          </div>
          <div className="mt-2 flex gap-3">
            <button type="button" className="text-[12px] font-semibold text-tomato-dark" onClick={() => onRun(r.prompt)}>
              Run now
            </button>
            <button
              type="button"
              className="text-[12px] font-semibold"
              onClick={() => onChange(routines.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))}
            >
              {r.enabled ? 'Pause' : 'Enable'}
            </button>
          </div>
        </div>
      ))}
      <RoutineWatches />
    </div>
  )
}

function RoutineWatches() {
  const [watches, setWatches] = useState(() => store.watches())
  return (
    <WatchEditor
      watches={watches}
      currentUrl=""
      onChange={(next) => {
        setWatches(next)
        store.saveWatches(next)
      }}
    />
  )
}

export function PipelinePanel({
  pipeline,
  onChange,
  onAsk,
}: {
  pipeline: PipelineRecord[]
  onChange: (p: PipelineRecord[]) => void
  onAsk: (prompt: string) => void
}) {
  const due = pipeline.filter((r) => r.nextTouchAt && r.nextTouchAt <= Date.now() && r.channel !== 'skip')
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">
        Local CRM/ATS. Follow-ups fire in this window on day 5 and day 14. Connect HubSpot or Ashby only to label
        artifacts — Tomato does not write to those products.
      </p>
      <button type="button" className="text-[12px] font-semibold text-tomato-dark" onClick={() => onAsk('Chase follow-ups')}>
        Chase follow-ups
      </button>
      {due.length > 0 && <p className="text-[12px] font-semibold">{due.length} due now</p>}
      {pipeline.length === 0 && <p className="text-sm text-ink-soft">Run a lead hunt or candidate source to fill this.</p>}
      {pipeline.slice(0, 40).map((r) => (
        <div key={r.id} className="rounded-2xl border border-line p-3 text-[12px]">
          <div className="font-semibold">{r.company || r.name}</div>
          <div className="text-ink-soft">
            {r.kind} · {r.fit} · {r.channel} · {r.status}
            {r.nextTouchAt ? ` · next ${new Date(r.nextTouchAt).toLocaleDateString()}` : ''}
          </div>
          {r.note ? <div className="mt-1 text-ink-soft">{r.note.slice(0, 120)}</div> : null}
          <button
            type="button"
            className="mt-1 font-semibold"
            onClick={() => onChange(pipeline.filter((x) => x.id !== r.id))}
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  )
}

export function ArtifactsList({ artifacts }: { artifacts: Artifact[] }) {
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">Decks, briefs, and sheets Ripe saved. Yours, on this device.</p>
      {artifacts.length === 0 && <p className="text-sm text-ink-soft">Run “Make a deck” or “To spreadsheet” on a page.</p>}
      {artifacts.map((a) => (
        <article key={a.id} className="rounded-2xl border border-line p-3">
          <div className="text-[10px] uppercase tracking-wider text-ink-soft">{a.kind}</div>
          <div className="text-sm font-semibold">{a.title}</div>
          <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-sans text-[12px] text-ink-soft">{a.body}</pre>
        </article>
      ))}
    </div>
  )
}

export function MeetingsPanel({
  transcripts,
  onChange,
  onAsk,
}: {
  transcripts: Transcript[]
  onChange: (t: Transcript[]) => void
  onAsk: (q: string) => void
}) {
  const [live, setLive] = useState('')
  const rec = useRef<SpeechRecognition | null>(null)
  const [on, setOn] = useState(false)

  useEffect(() => () => rec.current?.stop(), [])

  function toggle() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Ctor) {
      setLive('Speech recognition is not available in this browser. Type notes, then send to Ripe.')
      return
    }
    if (on) {
      rec.current?.stop()
      setOn(false)
      return
    }
    const r = new Ctor()
    r.continuous = true
    r.interimResults = true
    r.onresult = (e: SpeechRecognitionEvent) => {
      let t = ''
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript
      setLive(t)
    }
    rec.current = r
    r.start()
    setOn(true)
  }

  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">No meeting bot. Record on this device, attach to the thread, ask Ripe for decisions and drafts.</p>
      <button type="button" onClick={toggle} className="rounded-full bg-tomato px-4 py-2 text-[12px] font-semibold text-white">
        {on ? 'Stop recording' : 'Start recording'}
      </button>
      <textarea value={live} onChange={(e) => setLive(e.target.value)} className="h-28 w-full rounded-lg border border-line p-2 text-sm" placeholder="Transcript…" />
      <button
        type="button"
        className="text-[12px] font-semibold"
        onClick={() => {
          if (!live.trim()) return
          const item: Transcript = { id: uid('tr'), title: 'Voice note', text: live, createdAt: Date.now() }
          onChange([item, ...transcripts])
          onAsk(`Turn this transcript into: recap, decisions, owners, open questions, and a follow-up draft.\n\n${live}`)
          setLive('')
        }}
      >
        Send to Ripe
      </button>
      {transcripts.map((t) => (
        <div key={t.id} className="rounded-2xl border border-line p-3 text-[12px]">
          <div className="font-semibold">{t.title}</div>
          <p className="mt-1 text-ink-soft">{t.text.slice(0, 240)}</p>
        </div>
      ))}
    </div>
  )
}

function ChatGptImport() {
  const [text, setText] = useState('')
  return (
    <div className="space-y-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste a ChatGPT or Claude thread. It becomes company.md / projects.md notes."
        className="h-28 w-full rounded-lg border border-line p-2 text-[12px]"
      />
      <button
        type="button"
        className="text-[12px] font-semibold text-tomato-dark"
        onClick={() => {
          if (!text.trim()) return
          store.saveMemory([
            {
              id: uid('mem'),
              title: 'Imported thread',
              body: text.trim(),
              updatedAt: Date.now(),
              companionId: store.activeCompanionId(),
              path: 'projects.md',
            },
            ...store.memory(),
          ])
          setText('')
        }}
      >
        Save to memory
      </button>
    </div>
  )
}

export function ImportPanel({ onBookmarks }: { onBookmarks: (items: { url: string; title: string }[]) => void }) {
  return (
    <div className="space-y-3 text-sm">
      <p className="text-[12px] text-ink-soft">Import a Chrome/Firefox bookmarks HTML export. Optionally paste a ChatGPT/Claude export into memory.</p>
      <input
        type="file"
        accept=".html,text/html"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          const html = await file.text()
          const found = [...html.matchAll(/<a[^>]+href="(https?:[^"]+)"[^>]*>([^<]*)/gi)].map((m) => ({
            url: m[1],
            title: m[2] || m[1],
          }))
          onBookmarks(found.slice(0, 200))
        }}
      />
      <ChatGptImport />
    </div>
  )
}

export function HistoryPanel({
  history,
  onOpen,
}: {
  history: { url: string; title: string }[]
  onOpen: (url: string) => void
}) {
  return (
    <ul className="space-y-1 text-sm">
      {history.length === 0 && <li className="text-ink-soft">Nothing yet.</li>}
      {history.slice(0, 40).map((h) => (
        <li key={h.url + h.title}>
          <button type="button" className="truncate text-left hover:text-tomato-dark" onClick={() => onOpen(h.url)}>
            {h.title}
          </button>
        </li>
      ))}
    </ul>
  )
}

const FILE_PATHS = ['preferences.md', 'people.md', 'projects.md', 'company.md', 'style.md']

export function FilesIDE({
  memory,
  skills,
  onMemory,
  onSkills,
}: {
  memory: MemoryItem[]
  skills: Skill[]
  onMemory: (m: MemoryItem[]) => void
  onSkills: (s: Skill[]) => void
}) {
  const [open, setOpen] = useState('preferences.md')
  const memFile = memory.filter((m) => (m.path || 'preferences.md') === open)
  const skill = skills.find((s) => `skills/${s.id}.md` === open)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (skill) {
      setDraft(`# ${skill.name}\n\n${skill.description}\n\n---\n\n${skill.prompt}`)
      return
    }
    setDraft(memFile.map((m) => `## ${m.title}\n${m.body}`).join('\n\n') || `# ${open}\n\n`)
  }, [open, memory, skills])

  function save() {
    if (skill) {
      const [head, ...rest] = draft.split(/\n---\n/)
      const name = head.match(/^#\s+(.+)$/m)?.[1]?.trim() || skill.name
      const description = head.replace(/^#\s+.+$/m, '').trim()
      const prompt = rest.join('\n---\n').trim() || skill.prompt
      onSkills(skills.map((s) => (s.id === skill.id ? { ...s, name, description, prompt } : s)))
      return
    }
    onMemory([
      {
        id: uid('mem'),
        title: open.replace('.md', ''),
        body: draft,
        updatedAt: Date.now(),
        companionId: store.activeCompanionId(),
        path: open,
      },
      ...memory.filter((m) => (m.path || 'preferences.md') !== open),
    ])
  }

  return (
    <div className="flex h-full min-h-[420px] gap-3">
      <div className="w-36 shrink-0 space-y-1 overflow-auto text-[12px]">
        <div className="px-1 text-[10px] font-semibold uppercase tracking-wider text-ink-soft">Memory</div>
        {FILE_PATHS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setOpen(p)}
            className={`block w-full truncate rounded-lg px-2 py-1 text-left ${open === p ? 'bg-cream font-semibold' : 'hover:bg-cream/60'}`}
          >
            {p}
          </button>
        ))}
        <div className="px-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-ink-soft">Skills</div>
        {skills.slice(0, 24).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setOpen(`skills/${s.id}.md`)}
            className={`block w-full truncate rounded-lg px-2 py-1 text-left ${open === `skills/${s.id}.md` ? 'bg-cream font-semibold' : 'hover:bg-cream/60'}`}
          >
            {s.name}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-2 flex items-center justify-between text-[11px] text-ink-soft">
          <span>{open}</span>
          <button type="button" className="font-semibold text-tomato-dark" onClick={save}>
            Save
          </button>
        </div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          spellCheck={false}
          className="min-h-0 flex-1 resize-none rounded-xl border border-line bg-cream p-3 font-mono text-[12px] leading-relaxed outline-none"
        />
      </div>
    </div>
  )
}

export function McpEditor({ mcp, onChange }: { mcp: McpServer[]; onChange: (m: McpServer[]) => void }) {
  const [name, setName] = useState('Local MCP')
  const [url, setUrl] = useState('http://127.0.0.1:3845/mcp')
  return (
    <div className="mt-6 space-y-3">
      <p className="text-[12px] font-semibold">MCP servers</p>
      <p className="text-[12px] text-ink-soft">Register an address. Ripe calls tools/list and tools/call through Tomato’s proxy. Auth stays on this device.</p>
      <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <input value={url} onChange={(e) => setUrl(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <button
        type="button"
        className="rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-cream"
        onClick={() => onChange([{ id: uid('mcp'), name, url, connected: true }, ...mcp])}
      >
        Add server
      </button>
      {mcp.map((m) => (
        <div key={m.id} className="flex items-center justify-between rounded-2xl border border-line p-3">
          <div>
            <div className="text-sm font-semibold">{m.name}</div>
            <div className="text-[11px] text-ink-soft">{m.url}</div>
          </div>
          <button
            type="button"
            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${m.connected ? 'bg-vine text-white' : 'bg-cream'}`}
            onClick={() => onChange(mcp.map((x) => (x.id === m.id ? { ...x, connected: !x.connected } : x)))}
          >
            {m.connected ? 'Connected' : 'Connect'}
          </button>
        </div>
      ))}
    </div>
  )
}

export function WatchEditor({
  watches,
  currentUrl,
  onChange,
}: {
  watches: WatchItem[]
  currentUrl: string
  onChange: (w: WatchItem[]) => void
}) {
  return (
    <div className="mt-6 space-y-3">
      <p className="text-[12px] font-semibold">Page watches</p>
      <p className="text-[12px] text-ink-soft">Background check every few minutes while this window is open. Changed pages surface in Downloads/Files and can ping the companion.</p>
      <button
        type="button"
        className="text-[12px] font-semibold text-tomato-dark"
        onClick={() => {
          if (currentUrl.startsWith('tomato://')) return
          onChange([
            {
              id: uid('watch'),
              url: currentUrl,
              title: currentUrl,
              fingerprint: '',
              lastChecked: 0,
              changed: false,
              enabled: true,
            },
            ...watches,
          ])
        }}
      >
        Watch this tab
      </button>
      {watches.map((w) => (
        <div key={w.id} className="rounded-2xl border border-line p-3 text-[12px]">
          <div className="font-semibold">{w.title}</div>
          <div className="text-ink-soft">
            {w.changed ? 'Changed' : 'Watching'} · {w.lastChecked ? new Date(w.lastChecked).toLocaleString() : 'pending'}
          </div>
          <button type="button" className="mt-1 font-semibold" onClick={() => onChange(watches.map((x) => (x.id === w.id ? { ...x, enabled: !x.enabled, changed: false } : x)))}>
            {w.enabled ? 'Pause' : 'Enable'}
          </button>
        </div>
      ))}
    </div>
  )
}

export function VaultEditor({ vault, onChange }: { vault: VaultItem[]; onChange: (v: VaultItem[]) => void }) {
  const [host, setHost] = useState('')
  const [username, setUsername] = useState('')
  const [secret, setSecret] = useState('')
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-ink-soft">Passwords stay in local storage on this device. Companions may fill a matching field after you ask — they will not print the secret in chat.</p>
      <input value={host} onChange={(e) => setHost(e.target.value)} placeholder="example.com" className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="password" className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <button
        type="button"
        className="rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-cream"
        onClick={() => {
          if (!host.trim() || !secret.trim()) return
          onChange([{ id: uid('pw'), host: host.trim(), username, secret, updatedAt: Date.now() }, ...vault])
          setHost('')
          setUsername('')
          setSecret('')
        }}
      >
        Save locally
      </button>
      {vault.map((v) => (
        <div key={v.id} className="flex items-center justify-between rounded-2xl border border-line p-3 text-sm">
          <div>
            <div className="font-semibold">{v.host}</div>
            <div className="text-[11px] text-ink-soft">{v.username} · ••••••</div>
          </div>
          <button type="button" className="text-[11px] text-ink-soft" onClick={() => onChange(vault.filter((x) => x.id !== v.id))}>
            Delete
          </button>
        </div>
      ))}
    </div>
  )
}

export function DownloadsPanel({
  downloads,
  onOpen,
}: {
  downloads: DownloadItem[]
  onOpen?: (path: string) => void
}) {
  return (
    <div className="space-y-2 text-sm">
      <p className="text-[12px] text-ink-soft">Desktop captures Chromium downloads. In the web app, save artifacts instead.</p>
      {downloads.length === 0 && <p className="text-ink-soft">Nothing downloaded yet.</p>}
      {downloads.map((d) => (
        <div key={d.id} className="rounded-2xl border border-line p-3">
          <div className="font-semibold">{d.name}</div>
          <div className="text-[11px] text-ink-soft">{d.state}</div>
          {d.path && onOpen && (
            <button type="button" className="mt-1 text-[12px] font-semibold text-tomato-dark" onClick={() => onOpen(d.path!)}>
              Show in folder
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

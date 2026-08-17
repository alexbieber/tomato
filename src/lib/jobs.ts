import { uid } from './cn'
import { memoryFor } from './feedback'
import { wantsLoggedInWork } from './liveSession'
import { hostname } from './url'
import {
  companyFromTitle,
  duePipeline,
  ensureChaseRoutine,
  icpFromMemory,
  inferChannel,
  inferFit,
  pipelineSheet,
  scheduleFollowUps,
  upsertPipeline,
} from './pipeline'
import { companyResearch, companySheet, huntQuery, namedCompanies, parallelResearch, researchSheet } from './research'
import type { Playbook } from './playbook'
import { store } from './storage'
import type { AgentEvent, BrowserController, PipelineRecord } from './types'
import { emitAct, halted, wait } from './runUtil'
import { appForJob, draftToApp } from './apps'

export type JobLoop = 'sales' | 'talent' | 'compete' | 'followup' | 'morning' | 'meeting' | 'listen'

export function detectLoop(task: string, book: Playbook): JobLoop | null {
  const t = task.toLowerCase()
  if (wantsLoggedInWork(task)) return null
  if (/chase follow-?ups|due pipeline|who should i (nudge|follow)/i.test(t)) return 'followup'
  if (/morning brief|prep my day|from inbox, calendar/i.test(t)) return 'morning'
  if (/\b(customers? are saying|social listen|what people (are )?saying)\b/i.test(t)) return 'listen'
  if (/prep(?:are)? me for|meeting brief|next meeting on my calendar/i.test(t) && !/\b(find|source|hunt)\b/i.test(t)) {
    return 'meeting'
  }
  if (
    /competitive brief|one (sub-)?agent per|top \d+ competitors|competitors? of/i.test(t) ||
    (book.id === 'shade' && /brief|compet|alternativ|like this|companies/i.test(t))
  ) {
    return 'compete'
  }
  if (
    (book.id === 'harvest' || /\b(source|candidate|engineer|hiring|recruiter|frontend)\b/i.test(t)) &&
    /\b(find|source|research|pull|10 |5 |20 )/i.test(t)
  ) {
    if (book.id === 'vine') return 'sales'
    return 'talent'
  }
  if (
    book.id === 'vine' ||
    /\b(vp |director|icp|series [abc]|prospect|outbound|lead list|companies like this)\b/i.test(t)
  ) {
    if (/\b(find|source|research|pull|hunt|leads?|companies)\b/i.test(t)) return 'sales'
  }
  return null
}

export async function runJobLoop(
  loop: JobLoop,
  task: string,
  book: Playbook,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
) {
  if (loop === 'followup') return chaseFollowups(controller, onEvent)
  if (loop === 'morning') return morningBrief(controller, onEvent)
  if (loop === 'meeting') return meetingPrep(task, controller, onEvent)
  if (loop === 'compete') return competeLoop(task, controller, onEvent)
  if (loop === 'listen') return listenLoop(task, book, controller, onEvent)
  if (loop === 'talent') return prospectLoop('candidate', task, book, controller, onEvent)
  return prospectLoop('lead', task, book, controller, onEvent)
}

async function prospectLoop(
  kind: 'lead' | 'candidate',
  task: string,
  book: Playbook,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
) {
  const companionId = store.activeCompanionId()
  const icp = icpFromMemory(companionId)
  const asked = Number(task.match(/\b(\d{1,2})\b/)?.[1])
  const count = Number.isFinite(asked) && asked > 0 ? Math.min(asked, 20) : 8
  const query = huntQuery(book, task)

  const stepId = uid('step')
  onEvent({
    type: 'step',
    step: { id: stepId, kind: 'tool', label: `Spawning ${count} readers`, status: 'running' },
  })
  const subIds: string[] = []
  const rows = await parallelResearch(query, count, (i, n, title, url, status) => {
    if (status === 'running') {
      const id = uid('step')
      subIds[i] = id
      onEvent({
        type: 'step',
        step: {
          id,
          kind: 'tool',
          label: `Sub-agent ${i + 1}/${n} · ${hostname(url)}`,
          status: 'running',
          detail: title.slice(0, 80),
        },
      })
      onEvent({
        type: 'visual',
        action: { kind: 'look', x: 20 + (i % 5) * 14, y: 22 + Math.floor(i / 5) * 16, label: `Agent ${i + 1}` },
      })
      return
    }
    if (subIds[i]) onEvent({ type: 'step-update', id: subIds[i], patch: { status: 'done', detail: title.slice(0, 80) } })
  })
  onEvent({ type: 'step-update', id: stepId, patch: { status: 'done', detail: `${rows.length} sources` } })
  if (controller.isCancelled()) return halted(controller, onEvent) || 'Stopped. You took over.'

  const records: PipelineRecord[] = []
  let drafts = 0
  const draftCap = 5
  for (const row of rows) {
    const blob = `${row.title} ${row.line} ${row.text.slice(0, 1200)}`
    const fit = inferFit(task, blob)
    const channel = fit === 'no' ? 'skip' : inferChannel(row.url, blob)
    const company = companyFromTitle(row.title)
    const draft =
      channel === 'skip' || drafts >= draftCap
        ? undefined
        : kind === 'candidate'
          ? `Hi — your work at ${company} stood out (${row.line.slice(0, 90)}). Open to a short conversation about a role that matches?`
          : `Saw ${company} and wanted to be specific: ${row.line.slice(0, 110)} If the timing is wrong, happy to close the loop.`
    if (draft) drafts += 1
    const rec = upsertPipeline({
      kind,
      name: company,
      company,
      role: kind === 'candidate' ? task.slice(0, 48) : 'Prospect',
      channel,
      fit,
      status: draft ? 'drafted' : 'researched',
      sourceUrl: row.url,
      note: row.line,
      draft,
      companionId,
    })
    if (draft) scheduleFollowUps(rec, companionId)
    records.push(rec)
  }
  ensureChaseRoutine(companionId)

  const sheet = [
    kind === 'candidate' ? '# Talent pipeline' : '# Sales pipeline',
    icp ? `ICP from memory: ${icp}` : 'No ICP in memory yet — add one in Files (`icp.md`) for tighter fit.',
    '',
    pipelineSheet(records),
    '',
    '## Drafts (cap 5 — not sent)',
    ...records
      .filter((r) => r.draft)
      .map((r, i) => `${i + 1}. **${r.company}** · ${r.channel}\n${r.draft}`),
    '',
    '## Next',
    '1. Open a profile in Tomato desktop (you log in).',
    '2. Ask Vine/Harvest to type. Approve, then Approve Send.',
    '3. Follow-ups are queued for day 5 and day 14. Say **Chase follow-ups** anytime.',
    '',
    '_Local pipeline — not HubSpot/Ashby OAuth. Connect those apps to save a matching local artifact._',
    '',
    researchSheet(query, rows),
  ].join('\n')

  controller.saveArtifact('sheet', `${kind === 'candidate' ? 'Talent' : 'Sales'} · ${query.slice(0, 32)}`, sheet)
  const app = appForJob(kind === 'candidate' ? 'lead' : 'crm') || appForJob('leads')
  if (app) await draftToApp(controller, app.name, `${kind} pipeline`, sheet)
  onEvent({ type: 'visual', action: { kind: 'idle' } })
  onEvent({ type: 'text', text: sheet })
  return sheet
}

async function competeLoop(task: string, controller: BrowserController, onEvent: (event: AgentEvent) => void) {
  const snap = await controller.snapshot()
  let names = namedCompanies(task, snap.text)
  if (!names.length) {
    const rows = await parallelResearch(task.replace(/brief|compet/gi, 'alternatives').trim() || task, 5)
    names = [...new Set(rows.map((r) => companyFromTitle(r.title)))].slice(0, 3)
  }
  if (!names.length) names = ['this company']

  const stepId = uid('step')
  onEvent({
    type: 'step',
    step: { id: stepId, kind: 'tool', label: `One reader per company (${names.length})`, status: 'running' },
  })
  const briefs = await companyResearch(names, (i, n, title, url, status) => {
    onEvent({
      type: 'visual',
      action: { kind: 'look', x: 18 + i * 16, y: 28, label: title.slice(0, 18) },
    })
    if (status === 'done') {
      onEvent({
        type: 'step',
        step: {
          id: uid('step'),
          kind: 'tool',
          label: `${title}${url ? ` · ${hostname(url)}` : ''}`,
          status: 'done',
        },
      })
    }
  })
  onEvent({ type: 'step-update', id: stepId, patch: { status: 'done', detail: names.join(', ') } })

  for (const b of briefs) {
    upsertPipeline({
      kind: 'account',
      name: b.name,
      company: b.name,
      role: 'Competitor',
      channel: 'skip',
      fit: 'maybe',
      status: 'researched',
      sourceUrl: b.url || snap.url,
      note: b.product,
      companionId: store.activeCompanionId(),
    })
  }

  const text = companySheet(briefs)
  controller.saveArtifact('brief', `Compete · ${names.slice(0, 3).join(', ')}`.slice(0, 48), text)
  onEvent({ type: 'visual', action: { kind: 'idle' } })
  onEvent({ type: 'text', text })
  return text
}

async function listenLoop(
  task: string,
  book: Playbook,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
) {
  const query = huntQuery(book, task)
  const rows = await parallelResearch(query, 8, (i, n, title, url, status) => {
    if (status === 'running') {
      onEvent({
        type: 'step',
        step: {
          id: uid('step'),
          kind: 'tool',
          label: `Listen ${i + 1}/${n} · ${hostname(url)}`,
          status: 'running',
          detail: title.slice(0, 80),
        },
      })
    }
  })
  const text = [
    '# Social listening',
    new Date().toISOString().slice(0, 10),
    '',
    researchSheet(query, rows),
    '',
    '_Themes from public pages only. Quotes not on a source are omitted._',
  ].join('\n')
  controller.saveArtifact('brief', `Listen · ${query.slice(0, 32)}`, text)
  onEvent({ type: 'text', text })
  return text
}

async function chaseFollowups(controller: BrowserController, onEvent: (event: AgentEvent) => void) {
  const due = duePipeline()
  const waiting = store.pipeline().filter((r) => r.draft && r.channel !== 'skip').slice(0, 8)
  const rows = due.length ? due : waiting
  if (!rows.length) {
    const text = 'Pipeline is empty. Run a lead or candidate hunt first, then chase follow-ups.'
    onEvent({ type: 'text', text })
    return text
  }
  const text = [
    '# Follow-ups',
    due.length ? `${due.length} due now.` : 'Nothing due today — showing open drafts.',
    '',
    pipelineSheet(rows),
    '',
    '## Bumps (not sent)',
    ...rows.map((r) => {
      const bump = `Checking back on ${r.company}. Still useful if I share a tighter note on ${r.note.slice(0, 60)}?`
      return `### ${r.company}\n${bump}`
    }),
    '',
    'Open the person in Tomato desktop and ask to type. Second Approve to send.',
  ].join('\n')
  controller.saveArtifact('note', 'Follow-ups', text)
  onEvent({ type: 'text', text })
  return text
}

async function morningBrief(controller: BrowserController, onEvent: (event: AgentEvent) => void) {
  const lookId = uid('step')
  onEvent({ type: 'step', step: { id: lookId, kind: 'read', label: 'Compiling the brief', status: 'running' } })
  const tabs = await controller.readAllTabs()
  const due = duePipeline()
  const mem = memoryFor(store.activeCompanionId())
  onEvent({ type: 'step-update', id: lookId, patch: { status: 'done', detail: `${tabs.length} tabs` } })
  await emitAct(onEvent, controller, 'Tabs', { kind: 'look', x: 24, y: 22, label: tabs[0]?.title || 'This tab' })
  const text = [
    '# Morning brief',
    new Date().toLocaleString(),
    '',
    '## Urgent',
    due.length
      ? due.map((r) => `- **${r.company}** · ${r.channel} · ${r.note.slice(0, 80)}`).join('\n')
      : '- No pipeline follow-ups due. Hunt leads or source candidates to fill the queue.',
    '',
    '## Open tabs',
    tabs.length
      ? tabs
          .map((t) => `- **${t.title}** — ${t.url.replace(/^https?:\/\//, '')}`)
          .join('\n')
      : '- New tab. Open inbox, calendar, or a CRM view in this window.',
    '',
    '## Memory',
    mem.length ? mem.slice(0, 5).map((m) => `- ${m.title}: ${m.body.slice(0, 80)}`).join('\n') : '- Empty. Add `preferences.md` or `icp.md`.',
    '',
    '## Next hour',
    '1. Clear due follow-ups (Approve before send).',
    '2. Finish one open tab that is blocking someone else.',
    '',
    '_No Gmail/Calendar OAuth — this brief is tabs + pipeline + memory. Desktop session can read the live inbox tab._',
  ].join('\n')
  controller.saveArtifact('brief', 'Morning brief', text)
  onEvent({ type: 'visual', action: { kind: 'idle' } })
  onEvent({ type: 'text', text })
  return text
}

async function meetingPrep(task: string, controller: BrowserController, onEvent: (event: AgentEvent) => void) {
  const lookId = uid('step')
  onEvent({ type: 'step', step: { id: lookId, kind: 'read', label: 'Reading the tab', status: 'running' } })
  const snap = await controller.snapshot()
  const tabs = await controller.readAllTabs()
  onEvent({ type: 'step-update', id: lookId, patch: { status: 'done', detail: snap.title } })
  const company = companyFromTitle(snap.title)
  const pipe = store.pipeline().find((r) => company && r.company.toLowerCase().includes(company.toLowerCase().slice(0, 12)))
  const mem = memoryFor(store.activeCompanionId())
  const evidence =
    snap.text
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 40 && l.length < 180) || snap.title
  await wait(200)
  const text = [
    `# Meeting brief · ${snap.title}`,
    snap.url.replace(/^https?:\/\//, ''),
    '',
    `**Who / what:** ${company || snap.title}`,
    `**Why now:** ${task}`,
    `**On this page:** ${evidence}`,
    pipe ? `**Pipeline:** ${pipe.fit} · ${pipe.channel} · ${pipe.note}` : '**Pipeline:** no matching account yet.',
    '',
    '## 3 questions',
    '1. What does success look like in 90 days?',
    '2. Who else is in the room after this call?',
    '3. What would make this a no?',
    '',
    '## Objections to expect',
    '- Timing / incumbent / price. Stay on the page evidence, not a pitch.',
    '',
    '## After',
    'Draft a follow-up. Approve before send. I can log it to the local pipeline.',
    '',
    mem.length ? `## Memory\n${mem.slice(0, 4).map((m) => `- ${m.body.slice(0, 100)}`).join('\n')}` : '',
    tabs.length > 1 ? `\nOpen tabs used: ${tabs.map((t) => t.title).join('; ')}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  controller.saveArtifact('brief', `Meet · ${company || snap.title}`.slice(0, 48), text)
  onEvent({ type: 'text', text })
  return text
}

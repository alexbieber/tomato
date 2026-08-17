import { uid } from './cn'
import { extractiveHelp, searchWeb } from './page'
import { classifyIntent } from './intent'
import { helpMarkdown, playbookFor, type Playbook } from './playbook'
import { describePlan, needsPlan } from './plan'
import { huntQuery, parallelResearch, researchSheet } from './research'
import { appForJob, draftToApp } from './apps'
import {
  desktopNeededMarkdown,
  isDesktop,
  loginWall,
  outreachCap,
  sessionHelpMarkdown,
  wantsLoggedInWork,
} from './liveSession'
import { detectLoop, runJobLoop } from './jobs'
import {
  companyFromTitle,
  inferChannel,
  scheduleFollowUps,
  upsertPipeline,
} from './pipeline'
import {
  applyCreateCompanion,
  applyRememberAll,
  applyRoutine,
  applySaveSkill,
  applyWatch,
  parseMeta,
  showMemory,
  valueFromMemory,
} from './meta'
import { matchTarget } from './snapshot'
import { store } from './storage'
import type { AgentEvent, BrowserController, PageSnapshot, PageTarget } from './types'
import { hostname } from './url'
import { jobFromAsk, stripSkillTag } from './visualPlan'
import { emitAct, followOpenRequest, halted, wait } from './runUtil'

export async function runLite(userText: string, controller: BrowserController, onEvent: (event: AgentEvent) => void) {
  const task = stripSkillTag(userText)
  const companion = store.companions().find((c) => c.id === store.activeCompanionId())
  const book = playbookFor(companion)
  const intent = classifyIntent(userText)
  const agentOn = controller.agentMode()
  const companionId = store.activeCompanionId()

  const meta = parseMeta(task)
  if (meta.kind === 'save-skill') {
    const text = applySaveSkill(companionId)
    onEvent({ type: 'text', text })
    return text
  }
  if (meta.kind === 'routine') {
    const text = applyRoutine(meta.cadence, companionId)
    onEvent({ type: 'text', text })
    return text
  }
  if (meta.kind === 'show-memory') {
    const text = showMemory(companionId)
    onEvent({ type: 'text', text })
    return text
  }
  if (meta.kind === 'create-companion') {
    const text = applyCreateCompanion(meta.role)
    onEvent({ type: 'text', text })
    return text
  }
  if (meta.kind === 'watch') {
    const tab = controller.getActiveTab()
    const text = applyWatch(tab.url, tab.title)
    onEvent({ type: 'text', text })
    return text
  }
  if (meta.kind === 'remember-all') {
    const text = applyRememberAll(task, companionId)
    onEvent({ type: 'text', text })
    return text
  }
  if (meta.kind === 'fill-form') {
    return fillFromMemory(controller, onEvent, companionId, agentOn)
  }

  if (intent.kind === 'help') {
    const extra = controller.isDesktop() ? sessionHelpMarkdown() : desktopNeededMarkdown()
    const text = `${helpMarkdown(book, agentOn)}\n\n${extra}`
    onEvent({ type: 'text', text })
    return text
  }

  if (needsPlan(task, controller.planMode() || meta.kind === 'force-plan') && intent.kind !== 'open') {
    const plan = describePlan(task, book)
    onEvent({ type: 'text', text: plan })
    const go = await controller.requestConfirm('Run this plan?')
    if (!go) {
      const stopped = 'Paused. Tell me what to change, or Approve to run.'
      onEvent({ type: 'text', text: stopped })
      return stopped
    }
  }

  const opened = await followOpenRequest(task, controller, onEvent)
  if (opened === 'stopped') return 'Stopped. You took over.'

  if (wantsLoggedInWork(task)) {
    return liveOutreach(task, book, controller, onEvent)
  }

  const loop = detectLoop(task, book)
  if (loop) {
    return runJobLoop(loop, task, book, controller, onEvent)
  }

  if (intent.kind === 'hunt' || intent.kind === 'research') {
    return huntWork(task, intent.count, book, controller, onEvent)
  }

  if (intent.kind === 'search') {
    const query = intent.query
    const count = agentOn ? 1 : 0
    const found = await searchAndOpen(query, count, controller, onEvent)
    if (found === 'stopped') return 'Stopped. You took over.'
    if (count === 0) {
      const hits = Array.isArray(found) ? found : []
      const text = [
        `# Search · ${query}`,
        '',
        hits.length
          ? hits.map((r, i) => `${i + 1}. **${r.title}**\n${r.url}`).join('\n\n')
          : 'No results. Try a more specific query.',
        '',
        `_Turn Agent mode on and I’ll open the top result and walk it._`,
      ].join('\n')
      onEvent({ type: 'text', text })
      return text
    }
  }

  if (intent.kind === 'compare' || /compare|all tabs|these tabs|every tab/i.test(task)) {
    return compareTabs(task, controller, onEvent)
  }

  const lookId = uid('step')
  onEvent({ type: 'step', step: { id: lookId, kind: 'read', label: 'Reading the page', status: 'running' } })
  let snap = await controller.snapshot()
  onEvent({ type: 'step-update', id: lookId, patch: { status: 'done', detail: snap.title } })

  const walked = await walkAndAct(task, intent, book, snap, controller, onEvent, agentOn)
  if (walked.stop) return walked.stop
  snap = walked.snap

  if (intent.kind === 'type') {
    const typed = await controller.typeInto(intent.name, intent.value)
    await emitAct(onEvent, controller, `Typing into ${intent.name}`, {
      kind: 'click',
      x: 48,
      y: 40,
      label: `Type “${intent.value.slice(0, 24)}”`,
    })
    if (!typed.ok) {
      const text = `Could not type into “${intent.name}” on this tab. Use Tomato desktop to fill fields inside the live page, or tell me the exact label.`
      onEvent({ type: 'text', text })
      return text
    }
    snap = await controller.snapshot()
  }

  onEvent({ type: 'visual', action: { kind: 'think', x: 72, y: 40, label: thinkLabel(book, task) } })
  void controller.playVisual({ kind: 'think', x: 72, y: 40, label: thinkLabel(book, task) })
  const thinkId = uid('step')
  onEvent({ type: 'step', step: { id: thinkId, kind: 'think', label: thinkLabel(book, task), status: 'running' } })
  await wait(360)

  const page = { url: snap.url, title: snap.title, text: snap.text }
  const text = finishWork(task, book, page, snap)
  if (/deck|slide|brief|sheet|csv/i.test(task)) {
    controller.saveArtifact(
      /deck|slide/i.test(task) ? 'deck' : /sheet|csv|research|lead|hunt/i.test(task) ? 'sheet' : 'brief',
      page.title || 'Untitled',
      text,
    )
  }
  const app = appForJob(task)
  if (app && /outreach|lead|sheet|meeting|crm/i.test(task)) {
    await draftToApp(controller, app.name, page.title || task.slice(0, 40), text)
  }
  onEvent({ type: 'step-update', id: thinkId, patch: { status: 'done' } })
  onEvent({ type: 'visual', action: { kind: 'idle' } })
  onEvent({ type: 'text', text })
  return text
}

async function searchAndOpen(
  query: string,
  openCount: number,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
) {
  const stepId = uid('step')
  onEvent({ type: 'step', step: { id: stepId, kind: 'tool', label: `Search: ${query}`, status: 'running' } })
  onEvent({ type: 'visual', action: { kind: 'look', x: 50, y: 18, label: `Search: ${query}` } })
  const results = await searchWeb(query)
  onEvent({
    type: 'step-update',
    id: stepId,
    patch: { status: 'done', detail: results.length ? `${results.length} results` : 'no hits' },
  })
  if (!results.length) return [] as { title: string; url: string }[]
  if (!openCount || !controller.agentMode()) return results
  for (let i = 0; i < Math.min(openCount, results.length); i++) {
    const r = results[i]
    if (i === 0) {
      await emitAct(onEvent, controller, `Opening ${hostname(r.url)}`, {
        kind: 'click',
        x: 48,
        y: 22 + i * 12,
        label: r.title.slice(0, 40),
      })
      await controller.navigate(r.url)
    } else {
      await controller.openTab(r.url)
    }
    if (halted(controller, onEvent)) return 'stopped'
    await wait(500)
  }
  return results
}

async function huntWork(
  task: string,
  count: number,
  book: Playbook,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
) {
  const query = huntQuery(book, task)
  const stepId = uid('step')
  onEvent({
    type: 'step',
    step: { id: stepId, kind: 'tool', label: `Spawning ${count} sub-agents`, status: 'running' },
  })
  onEvent({ type: 'visual', action: { kind: 'think', x: 50, y: 30, label: 'Spawning readers' } })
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
    if (subIds[i]) {
      onEvent({ type: 'step-update', id: subIds[i], patch: { status: 'done', detail: title.slice(0, 80) } })
    }
  })
  onEvent({ type: 'step-update', id: stepId, patch: { status: 'done', detail: `${rows.length} sources` } })
  if (controller.isCancelled()) return halted(controller, onEvent) || 'Stopped. You took over.'
  const text = researchSheet(query, rows)
  controller.saveArtifact('sheet', query.slice(0, 48), text)
  const app = appForJob(task) || appForJob('leads')
  if (app) await draftToApp(controller, app.name, `Sheet · ${query.slice(0, 32)}`, text)
  onEvent({ type: 'visual', action: { kind: 'idle' } })
  onEvent({ type: 'text', text })
  return text
}

async function compareTabs(_task: string, controller: BrowserController, onEvent: (event: AgentEvent) => void) {
  const lookId = uid('step')
  onEvent({ type: 'step', step: { id: lookId, kind: 'read', label: 'Opening the tabs', status: 'running' } })
  const tabs = await controller.readAllTabs()
  onEvent({ type: 'step-update', id: lookId, patch: { status: 'done', detail: `${tabs.length} tabs` } })
  await emitAct(onEvent, controller, 'Left tab', { kind: 'look', x: 16, y: 22, label: tabs[0]?.title || 'This tab' })
  if (tabs[1]) await emitAct(onEvent, controller, 'Right tab', { kind: 'look', x: 84, y: 22, label: tabs[1].title })
  const out = [
    '# Open tabs',
    `${tabs.length} source${tabs.length === 1 ? '' : 's'}`,
    '',
    '## Comparison',
    ...tabs.map(
      (t, i) =>
        `${i + 1}. **${t.title}** (${t.url.replace(/^https?:\/\//, '')}) — ${t.text.split('\n').find((l) => l.trim()) || 'No extract.'}`,
    ),
    '',
    '_Companion walked every open tab. Add a key for a deeper comparison._',
  ].join('\n')
  onEvent({ type: 'visual', action: { kind: 'idle' } })
  onEvent({ type: 'text', text: out })
  return out
}

async function walkAndAct(
  task: string,
  intent: ReturnType<typeof classifyIntent>,
  book: Playbook,
  start: PageSnapshot,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
  agentOn: boolean,
): Promise<{ snap: PageSnapshot; stop: string | null }> {
  let snap = start
  const focus = pickWalk(snap.targets, intent, book, task)
  for (const t of focus.slice(0, 4)) {
    const kind = t.kind === 'link' || t.kind === 'button' ? 'highlight' : 'look'
    const ran = await emitAct(onEvent, controller, t.name, {
      kind,
      x: t.x,
      y: t.y,
      w: 32,
      h: 12,
      label: t.name,
    })
    if (ran.stop) return { snap, stop: ran.stop }
  }

  const follow = pickFollow(snap.targets, intent, book, task, snap.url)
  if (!follow || !agentOn) return { snap, stop: null }

  const seen = new Set<string>([snap.url.replace(/\/$/, '')])
  let current: PageTarget | undefined = follow
  for (let hop = 0; hop < 3 && current; hop++) {
    const stepId = uid('step')
    onEvent({
      type: 'step',
      step: { id: stepId, kind: 'act', label: `Click “${current.name}”`, status: 'running' },
    })
    const result = await controller.click(current.id)
    onEvent({
      type: 'step-update',
      id: stepId,
      patch: { status: result.ok ? 'done' : 'error', detail: result.detail },
    })
    if (controller.isCancelled()) return { snap, stop: halted(controller, onEvent) }
    await wait(400)
    snap = await controller.snapshot()
    seen.add(snap.url.replace(/\/$/, ''))
    const next = pickFollow(snap.targets, intent, book, task, snap.url)
    if (!next?.href) break
    try {
      const abs = new URL(next.href, snap.url).href.replace(/\/$/, '')
      if (seen.has(abs)) break
    } catch {
      break
    }
    current = hop < 2 ? next : undefined
  }
  return { snap, stop: null }
}

function pickWalk(targets: PageTarget[], intent: ReturnType<typeof classifyIntent>, book: Playbook, task: string) {
  if (intent.kind === 'click') {
    const hit = matchTarget(targets, intent.name)
    return hit ? [hit] : targets.slice(0, 3)
  }
  const job = intent.kind === 'work' ? intent.job : jobFromAsk(task)
  const scored = targets
    .map((t) => {
      let n = 0
      if (book.lookFor.test(t.name) || book.lookFor.test(t.href || '')) n += 3
      if (job === 'pricing' && /pric|plan|billing|buy/i.test(t.name)) n += 4
      if (job === 'leads' && /team|people|about|career|linkedin/i.test(t.name)) n += 4
      if (job === 'outreach' && /contact|demo|sales|about/i.test(t.name)) n += 3
      return { t, n }
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.t)
  return (scored.length ? scored : targets.filter((t) => t.kind !== 'input')).slice(0, 4)
}

function pickFollow(
  targets: PageTarget[],
  intent: ReturnType<typeof classifyIntent>,
  book: Playbook,
  task: string,
  currentUrl: string,
) {
  if (intent.kind === 'click') return matchTarget(targets, intent.name)
  if (intent.kind === 'type' || intent.kind === 'help' || intent.kind === 'compare' || intent.kind === 'search') {
    return undefined
  }
  const job = intent.kind === 'work' ? intent.job : jobFromAsk(task)
  const asked = /\b(click|press|open the|go to the|find (?:the )?(?:pric|demo|career|contact|about|plan)|next|load more|see all)\b/i.test(task)
  if (!asked && job !== 'pricing' && job !== 'leads' && job !== 'sheet' && job !== 'extract') return undefined
  const want =
    job === 'pricing' || job === 'extract' || /pric|plan|extract/i.test(task)
      ? /pric|plan|billing|next|more|see all|load more/i
      : job === 'leads' || /career|hiring|team/i.test(task)
        ? /career|job|team|people|about|next|more/i
        : /contact|demo|talk to sales/.test(task)
          ? /contact|demo|talk to sales|next/i
          : book.lookFor
  const hit = targets.find((t) => t.kind === 'link' && t.href && want.test(`${t.name} ${t.href}`) && !t.risky)
  if (!hit?.href) return undefined
  try {
    const here = new URL(currentUrl)
    const there = new URL(hit.href, here)
    if (here.host === there.host && here.pathname.replace(/\/$/, '') === there.pathname.replace(/\/$/, '')) return undefined
  } catch {
    /* ignore */
  }
  return hit
}

function thinkLabel(book: Playbook, task: string) {
  const job = jobFromAsk(task)
  if (job === 'pricing') return 'Building a price table'
  if (job === 'outreach') return 'Drafting — not sending'
  if (job === 'leads') return 'Building the list'
  if (job === 'extract' || job === 'sheet') return 'Extracting rows'
  if (job === 'listen') return 'Listening across sources'
  if (book.id === 'canopy') return 'Bullets, not an essay'
  return 'Drafting'
}

async function fillFromMemory(
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
  companionId: string,
  agentOn: boolean,
) {
  if (!agentOn) {
    const text = 'Turn Agent mode on so I can type into this form. I will not submit it.'
    onEvent({ type: 'text', text })
    return text
  }
  const snap = await controller.snapshot()
  const inputs = snap.targets.filter((t) => t.kind === 'input')
  if (!inputs.length) {
    const text = 'No form fields on this tab. Open the form page, then ask again.'
    onEvent({ type: 'text', text })
    return text
  }
  const filled: string[] = []
  for (const field of inputs.slice(0, 8)) {
    const value =
      valueFromMemory(field.name, companionId) ||
      (() => {
        const host = hostname(controller.getActiveTab().url)
        const vault = store.vault().find((v) => host.includes(v.host) || v.host.includes(host))
        if (!vault) return null
        if (/password|passwd|secret/i.test(field.name)) return vault.secret
        if (/user|login|email|e-mail/i.test(field.name)) return vault.username || null
        return null
      })()
    if (!value) continue
    await emitAct(onEvent, controller, `Fill ${field.name}`, {
      kind: 'click',
      x: field.x,
      y: field.y,
      label: field.name,
    })
    const typed = await controller.typeInto(field.id, value)
    const shown = /password|passwd|secret/i.test(field.name) ? '••••••' : value
    filled.push(`- **${field.name}** → ${typed.ok ? shown : typed.detail}`)
  }
  const text = [
    '# Form fill',
    filled.length ? filled.join('\n') : 'No memory matched these fields. Add name / email / company in Memory, then retry.',
    '',
    '_I did not submit. Approve if you want me to click a send/submit control._',
  ].join('\n')
  onEvent({ type: 'text', text })
  return text
}

async function liveOutreach(
  task: string,
  book: Playbook,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
) {
  if (!isDesktop() && !controller.isDesktop()) {
    const text = desktopNeededMarkdown()
    onEvent({ type: 'text', text })
    return text
  }

  const cap = outreachCap(task)
  let snap = await controller.snapshot()
  if (loginWall(snap.text, snap.url)) {
    const text = [
      '# Sign in on this tab',
      'This looks like a login wall. Sign in **in the Tomato window** — do not paste a password in chat.',
      '',
      sessionHelpMarkdown(),
    ].join('\n')
    onEvent({ type: 'text', text })
    return text
  }

  if (!/linkedin\.com|mail\.google|hubspot|salesforce|twitter|x\.com/i.test(snap.url) && /linkedin/i.test(task)) {
    onEvent({ type: 'step', step: { id: uid('step'), kind: 'nav', label: 'Opening LinkedIn', status: 'running' } })
    await controller.navigate('https://www.linkedin.com/')
    await wait(1400)
    snap = await controller.snapshot()
    if (loginWall(snap.text, snap.url)) {
      const text =
        'LinkedIn is open. Sign in in this window, then ask again. I will not take your password.'
      onEvent({ type: 'text', text })
      return text
    }
  }

  const observation =
    snap.text
      .split(/\n+/)
      .map((l) => l.trim())
      .find((l) => l.length > 40 && l.length < 220 && !/sign in|cookie|skip to/i.test(l)) || snap.title
  const draft = [
    `Saw ${snap.title} and wanted to be specific.`,
    observation,
    'If the timing is wrong, happy to close the loop.',
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 650)

  const composer =
    matchTarget(snap.targets.filter((t) => t.kind === 'input'), 'message') ||
    matchTarget(snap.targets.filter((t) => t.kind === 'input'), 'write') ||
    snap.targets.find((t) => t.kind === 'input')
  const sendBtn =
    matchTarget(snap.targets, 'Send') ||
    matchTarget(snap.targets, 'Message') ||
    matchTarget(snap.targets, 'Connect')

  const typeOk = await controller.requestConfirm(`Type this draft into the composer? I will not click Send yet.\n\n${draft.slice(0, 280)}`)
  if (!typeOk) {
    const text = ['# Draft — not typed', draft, '', `_Cap this run: ${cap}. Approve to type, then Approve again to send._`].join('\n')
    onEvent({ type: 'text', text })
    return text
  }

  if (composer) {
    await emitAct(onEvent, controller, `Type draft`, { kind: 'click', x: composer.x, y: composer.y, label: composer.name })
    await controller.typeInto(composer.name || composer.id, draft)
    await wait(900)
  }

  let sent = 'Draft is in the composer. I did not send.'
  if (sendBtn) {
    const goSend = await controller.requestConfirm(`Click “${sendBtn.name}”? This leaves this device.`)
    if (goSend) {
      await controller.click(sendBtn.name)
      sent = `Clicked “${sendBtn.name}” after you Approved.`
    } else {
      sent = `Skipped “${sendBtn.name}”. The draft stays for you to send.`
    }
  }

  const text = [
    `# Live session · ${book.name}`,
    snap.url.replace(/^https?:\/\//, ''),
    '',
    '## Draft',
    draft,
    '',
    sent,
    '',
    `This run stops at ${cap} profile(s). Open the next profile and ask again — I will not blast a hundred sends.`,
    '',
    'Logged to the local pipeline with follow-ups on day 5 and day 14.',
    '',
    `_${book.voice}_`,
  ].join('\n')

  const rec = upsertPipeline({
    kind: book.id === 'harvest' ? 'candidate' : 'lead',
    name: snap.title,
    company: companyFromTitle(snap.title),
    role: book.id === 'harvest' ? 'Candidate' : 'Prospect',
    channel: inferChannel(snap.url, snap.text),
    fit: 'maybe',
    status: /Clicked/.test(sent) ? 'sent' : 'typed',
    sourceUrl: snap.url,
    note: observation.slice(0, 180),
    draft,
    companionId: store.activeCompanionId(),
  })
  scheduleFollowUps(rec, store.activeCompanionId())

  onEvent({ type: 'text', text })
  return text
}

function finishWork(
  task: string,
  book: Playbook,
  page: { url: string; title: string; text: string },
  snap: PageSnapshot,
) {
  const body = extractiveHelp(task, page)
  const ctas = snap.targets
    .filter((t) => t.kind !== 'input')
    .slice(0, 6)
    .map((t) => `- ${t.risky ? '⚠︎ ' : ''}**${t.name}**${t.href ? ` — ${t.href.replace(/^https?:\/\//, '')}` : ''}`)
  const footer = [
    '',
    `## ${book.name} on this page`,
    ctas.length ? ctas.join('\n') : '- No clickable controls detected.',
    '',
    `_${book.voice}_`,
  ].join('\n')
  if (/tomato:\/\/new/.test(page.url)) {
    return helpMarkdown(book, true)
  }
  if (/one sentence|in one (line|sentence)|just tell me|tldr\b/i.test(task)) {
    return body
  }
  return `${body}\n${footer}`
}

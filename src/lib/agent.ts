import { uid } from './cn'
import { searchWeb } from './page'
import { complete, hasKey, type LlmMessage } from './llm'
import { runLite } from './liteAgent'
import { playbookFor } from './playbook'
import { describePlan, needsPlan } from './plan'
import { huntQuery, parallelResearch, researchSheet, companyResearch, companySheet, namedCompanies } from './research'
import { draftToApp } from './apps'
import { memoryFor } from './feedback'
import { handleMetaText, parseMeta, applyWatch } from './meta'
import { followOpenRequest, halted, wait } from './runUtil'
import { formatSnapshot } from './snapshot'
import { store } from './storage'
import type { AgentEvent, BrowserController, ChatMessage, MemoryItem } from './types'
import { normalizeInput } from './url'
import { planVisuals, stripSkillTag } from './visualPlan'
import { detectLoop, runJobLoop } from './jobs'
import { wantsLoggedInWork } from './liveSession'
import { pipelineSheet, upsertPipeline } from './pipeline'

export type { AgentEvent }

const SYSTEM = `You are a companion inside Tomato, an agentic browser — a teammate sitting next to the live tab, not a chatbot.
You observe the page, act on it, then observe again. Prefer doing the work over describing a plan — unless plan mode is on, in which case you already showed a plan.

Loop:
1. snapshot_page before answering about "this page" or clicking.
2. click / type_text / scroll_page / navigate / open_tab to make progress.
3. snapshot_page again after each action that changes the page.
4. For many companies, leads, or candidates: call parallel_research, then log_pipeline (fit, channel, draft). Cap drafts at 5.
5. Competitive briefs: company_research — one reader per named company, then a side-by-side sheet.
6. Answer from what you actually saw. Cite URLs you opened.
7. Fill forms from memory when asked. Never submit, send, or purchase without requestConfirm.

Rules:
- Match click/type targets to ids or visible names from the snapshot. Never invent selectors.
- Ask before anything irreversible (send, purchase, delete, post, signup, checkout, submit). Never send email or messages.
- If agent mode is OFF, only read and answer — do not click, type, or navigate.
- If the user asks to open/visit a URL, navigate first, then snapshot.
- Use read_all_tabs for "these tabs" / compare.
- Save finished decks, briefs, and sheets with save_artifact.
- Use draft_to_app when Gmail, HubSpot, Ashby, Sheets, or Slack is connected. That only saves a local draft.
- Use log_pipeline / list_pipeline for the local CRM/ATS. Follow-ups are day 5 and day 14. Chase with list_pipeline.
- Save a repeatable workflow with save_skill when the user says it worked or "save this".
- Never invent prices, names, or quotes that are not on the page or in tool results.
- Be concise, operator-grade markdown.
- Follow skill prompts closely when included.
- You cannot type the user's password. If the tab is a login wall, stop and tell them to sign in in this window.
- If they are already logged in (desktop webview), use snapshot_page / click / type_text on that live session — including LinkedIn, Gmail, or CRM.
- Never click Send, Connect, Message, InMail, or Invite without the user confirming. Type the draft first, then ask again before Send.
- Do not run unattended bulk outreach. Cap a run at 5 profiles. Human delay between actions. After 5, stop.
- Never ask for passwords, cookies, or one-time codes in chat.`

function parseArgs(raw: string): Record<string, string> {
  try {
    return JSON.parse(raw || '{}') as Record<string, string>
  } catch {
    return {}
  }
}

export async function runAgent(
  userText: string,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
): Promise<string> {
  const task = stripSkillTag(userText)
  const companion = store.companions().find((c) => c.id === store.activeCompanionId())
  const book = playbookFor(companion)
  const connections = store.connections().filter((c) => c.connected).map((c) => c.name)
  const settings = store.settings()
  const memory = memoryFor(store.activeCompanionId())
  const memoryBlock = memory.length
    ? `\n\nKnown memory (editable by the user):\n${memory.map((m) => `- ${m.path || m.title}: ${m.body}`).join('\n')}`
    : ''
  const identity = `\nYou are ${book.name} (${book.role}). ${book.voice} ${companion?.brief || ''}`
  const apps = connections.length ? `\nConnected apps (local, user-approved): ${connections.join(', ')}.` : ''
  const mode = [
    settings.agentMode
      ? 'Agent mode is ON: you may click, type, scroll, navigate, and open tabs. Ask before irreversible actions.'
      : 'Agent mode is OFF: do not click, type, or navigate. Answer from context.',
    settings.planMode
      ? 'Plan mode is ON: a plan was already shown; execute it.'
      : 'Plan mode is OFF: do the work unless the task is high-stakes.',
  ].join(' ')

  const meta = parseMeta(task)
  if (meta.kind === 'watch') {
    const tab = controller.getActiveTab()
    const text = applyWatch(tab.url, tab.title)
    onEvent({ type: 'text', text })
    return text
  }
  const metaText = handleMetaText(task, store.activeCompanionId())
  if (metaText) {
    onEvent({ type: 'text', text: metaText })
    return metaText
  }
  if (parseMeta(task).kind === 'fill-form') {
    return runLite(userText, controller, onEvent)
  }

  if (!hasKey(settings)) {
    return runLite(userText, controller, onEvent)
  }

  if (needsPlan(task, controller.planMode() || parseMeta(task).kind === 'force-plan')) {
    onEvent({ type: 'text', text: describePlan(task, book) })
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
    return runLite(userText, controller, onEvent)
  }
  const loop = detectLoop(task, book)
  if (loop) {
    return runJobLoop(loop, task, book, controller, onEvent)
  }

  const liveUrl = controller.getActiveTab().url
  const tabHint =
    opened === 'opened' && !liveUrl.startsWith('tomato://')
      ? `\n\nThe current tab is now ${liveUrl}. Snapshot that page before answering.`
      : ''

  const messages: LlmMessage[] = [
    { role: 'system', content: SYSTEM + identity + apps + '\n' + mode + memoryBlock },
    { role: 'user', content: task + tabHint },
  ]

  for (let i = 0; i < 10; i++) {
    const halt = halted(controller, onEvent)
    if (halt) return halt
    const thinkId = uid('step')
    onEvent({
      type: 'step',
      step: { id: thinkId, kind: 'think', label: i === 0 ? 'Planning' : 'Continuing', status: 'running' },
    })
    onEvent({ type: 'visual', action: { kind: 'think', x: 70, y: 38, label: i === 0 ? 'Planning' : 'Continuing' } })
    void controller.playVisual({ kind: 'think', x: 70, y: 38, label: i === 0 ? 'Planning' : 'Continuing' })
    let result: { text: string; toolCalls: { id: string; name: string; arguments: string }[] }
    try {
      result = await complete(messages, settings)
    } catch (error) {
      onEvent({
        type: 'step-update',
        id: thinkId,
        patch: { status: 'error', detail: error instanceof Error ? error.message : 'LLM failed' },
      })
      throw error
    }
    onEvent({ type: 'step-update', id: thinkId, patch: { status: 'done' } })
    const afterThink = halted(controller, onEvent)
    if (afterThink) return afterThink

    if (!result.toolCalls.length) {
      onEvent({ type: 'text', text: result.text })
      return result.text
    }

    messages.push({
      role: 'assistant',
      content: result.text,
      tool_calls: result.toolCalls,
    })

    for (const call of result.toolCalls) {
      const haltTool = halted(controller, onEvent)
      if (haltTool) return haltTool
      const args = parseArgs(call.arguments)
      const stepId = uid('step')
      const label = toolLabel(call.name, args)
      onEvent({
        type: 'step',
        step: {
          id: stepId,
          kind:
            call.name === 'navigate' || call.name === 'open_tab'
              ? 'nav'
              : call.name === 'read_page' || call.name === 'snapshot_page'
                ? 'read'
                : call.name === 'click' || call.name === 'type_text' || call.name === 'scroll_page'
                  ? 'act'
                  : 'tool',
          label,
          status: 'running',
        },
      })
      const output = await runTool(call.name, args, controller, userText, onEvent)
      onEvent({ type: 'step-update', id: stepId, patch: { status: 'done', detail: output.slice(0, 180) } })
      messages.push({ role: 'tool', tool_call_id: call.id, name: call.name, content: output })
    }
  }

  const fallback = 'I hit the step limit. Ask me to continue from here.'
  onEvent({ type: 'text', text: fallback })
  return fallback
}

function toolLabel(name: string, args: Record<string, string>) {
  if (name === 'read_page') return 'Reading the page'
  if (name === 'snapshot_page') return 'Reading page structure'
  if (name === 'navigate') return `Opening ${args.url || 'a page'}`
  if (name === 'open_tab') return `New tab ${args.url || ''}`
  if (name === 'search_web') return `Search: ${args.query || ''}`
  if (name === 'remember') return `Remembering ${args.title || 'a note'}`
  if (name === 'read_all_tabs') return 'Reading every open tab'
  if (name === 'save_artifact') return `Saving ${args.kind || 'artifact'}`
  if (name === 'click') return `Click “${args.target || args.name || 'control'}”`
  if (name === 'type_text') return `Type into ${args.target || args.name || 'field'}`
  if (name === 'scroll_page') return 'Scrolling'
  if (name === 'parallel_research') return `Parallel research: ${args.query || ''}`
  if (name === 'company_research') return `Company research: ${args.names || args.query || ''}`
  if (name === 'log_pipeline') return `Pipeline · ${args.company || args.name || 'account'}`
  if (name === 'list_pipeline') return 'Listing pipeline'
  if (name === 'draft_to_app') return `Draft to ${args.app || 'app'}`
  if (name === 'save_skill') return `Save skill ${args.name || ''}`
  if (name === 'call_mcp') return `MCP ${args.server || ''} · ${args.tool || ''}`
  return name
}

async function runTool(
  name: string,
  args: Record<string, string>,
  controller: BrowserController,
  userText: string,
  onEvent?: (event: AgentEvent) => void,
) {
  if (name === 'snapshot_page') {
    const snap = await controller.snapshot()
    const first = snap.targets[0]
    if (first) {
      await controller.playVisual({ kind: 'look', x: first.x, y: first.y, label: snap.title })
    }
    return formatSnapshot(snap)
  }
  if (name === 'read_page') {
    await browseVisually(controller, userText)
    const page = await controller.readPage()
    return `URL: ${page.url}\nTitle: ${page.title}\n\n${page.text}`
  }
  if (name === 'click' && (args.target || args.name)) {
    if (!controller.agentMode()) return 'Agent mode is off. Turn it on to click.'
    const needle = args.target || args.name
    const result = await controller.click(needle)
    return result.ok ? result.detail : `Click failed: ${result.detail}`
  }
  if (name === 'type_text' && (args.target || args.name) && args.text) {
    if (!controller.agentMode()) return 'Agent mode is off. Turn it on to type.'
    const result = await controller.typeInto(args.target || args.name, args.text)
    return result.ok ? result.detail : `Type failed: ${result.detail}`
  }
  if (name === 'scroll_page') {
    const dir = (args.amount || args.direction || 'down').toLowerCase()
    const px = dir === 'up' ? -420 : dir === 'page' ? 720 : Number(dir) || 420
    await controller.scrollPage(px)
    await controller.playVisual({ kind: 'scroll', x: 50, y: 48, label: 'Scrolling' })
    return `Scrolled ${px > 0 ? 'down' : 'up'}.`
  }
  if (name === 'navigate' && args.url) {
    if (!controller.agentMode()) return 'Agent mode is off. Turn it on to navigate.'
    await controller.playVisual({ kind: 'look', x: 48, y: 18, label: 'Opening page' })
    await controller.navigate(normalizeInput(args.url))
    await wait(900)
    const snap = await controller.snapshot()
    return `Navigated to ${snap.url}\nTitle: ${snap.title}\n\n${formatSnapshot(snap).slice(0, 6000)}`
  }
  if (name === 'open_tab' && args.url) {
    if (!controller.agentMode()) return 'Agent mode is off. Turn it on to open tabs.'
    await controller.openTab(normalizeInput(args.url))
    return `Opened ${args.url} in a new tab.`
  }
  if (name === 'search_web' && args.query) {
    const results = await searchWeb(args.query)
    if (!results.length) return `No results for ${args.query}. You can navigate to https://duckduckgo.com/?q=${encodeURIComponent(args.query)}`
    return results.map((r, i) => `${i + 1}. ${r.title}\n${r.url}`).join('\n\n')
  }
  if (name === 'remember' && args.title && args.body) {
    const item: MemoryItem = {
      id: uid('mem'),
      title: args.title,
      body: args.body,
      updatedAt: Date.now(),
      companionId: store.activeCompanionId(),
    }
    store.saveMemory([item, ...store.memory()])
    return `Saved memory “${item.title}”.`
  }
  if (name === 'read_all_tabs') {
    const tabs = await controller.readAllTabs()
    if (!tabs.length) return 'No readable tabs.'
    return tabs
      .map((t, i) => `TAB ${i + 1}\nURL: ${t.url}\nTitle: ${t.title}\n\n${t.text.slice(0, 4000)}`)
      .join('\n\n----\n\n')
  }
  if (name === 'save_artifact' && args.title && args.body) {
    const kind = (['deck', 'brief', 'sheet', 'note'].includes(args.kind) ? args.kind : 'note') as
      | 'deck'
      | 'brief'
      | 'sheet'
      | 'note'
    controller.saveArtifact(kind, args.title, args.body)
    return `Saved ${kind} “${args.title}”.`
  }
  if (name === 'parallel_research' && args.query) {
    const book = playbookFor(store.companions().find((c) => c.id === store.activeCompanionId()))
    const n = Math.min(20, Math.max(1, Number(args.count) || 5))
    const query = huntQuery(book, args.query)
    const subIds: string[] = []
    const rows = await parallelResearch(query, n, (i, total, title, url, status) => {
      if (!onEvent) return
      if (status === 'running') {
        const id = uid('step')
        subIds[i] = id
        onEvent({
          type: 'step',
          step: {
            id,
            kind: 'tool',
            label: `Sub-agent ${i + 1}/${total} · ${url.replace(/^https?:\/\//, '').split('/')[0]}`,
            status: 'running',
            detail: title.slice(0, 80),
          },
        })
        return
      }
      if (subIds[i]) onEvent({ type: 'step-update', id: subIds[i], patch: { status: 'done', detail: title.slice(0, 80) } })
    })
    const sheet = researchSheet(query, rows)
    controller.saveArtifact('sheet', query.slice(0, 48), sheet)
    return sheet
  }
  if (name === 'company_research') {
    const snap = await controller.snapshot()
    const names = (args.names || '')
      .split(/,/)
      .map((s) => s.trim())
      .filter(Boolean)
    const list = names.length ? names : namedCompanies(args.query || userText, snap.text)
    if (!list.length) return 'Name the companies (comma-separated) or run this on a page that lists competitors.'
    const briefs = await companyResearch(list)
    const sheet = companySheet(briefs)
    controller.saveArtifact('brief', `Compete · ${list.slice(0, 3).join(', ')}`.slice(0, 48), sheet)
    return sheet
  }
  if (name === 'log_pipeline') {
    const rec = upsertPipeline({
      kind: /candidate|talent/i.test(args.kind || '') ? 'candidate' : /compet/i.test(args.kind || '') ? 'account' : 'lead',
      name: args.name || args.company || 'Unknown',
      company: args.company || args.name || 'Unknown',
      role: args.role || '',
      channel: /inmail/i.test(args.channel || '')
        ? 'inmail'
        : /email/i.test(args.channel || '')
          ? 'email'
          : /skip/i.test(args.channel || '')
            ? 'skip'
            : /dm/i.test(args.channel || '')
              ? 'dm'
              : 'connection',
      fit: /fit/i.test(args.fit || '') ? 'fit' : /no/i.test(args.fit || '') ? 'no' : 'maybe',
      status: args.draft ? 'drafted' : 'researched',
      sourceUrl: args.url || controller.getActiveTab().url,
      note: args.note || '',
      draft: args.draft,
      companionId: store.activeCompanionId(),
    })
    return `Logged ${rec.company} · ${rec.fit} · ${rec.channel}`
  }
  if (name === 'list_pipeline') {
    const rows = store.pipeline()
    if (!rows.length) return 'Pipeline is empty.'
    return pipelineSheet(rows.slice(0, 40))
  }
  if (name === 'draft_to_app' && args.app && args.title && args.body) {
    const result = await draftToApp(controller, args.app, args.title, args.body)
    return result.detail
  }
  if (name === 'save_skill' && args.name && args.prompt) {
    const skill = {
      id: uid('skill'),
      name: args.name,
      description: 'Learned from a run',
      prompt: args.prompt,
      companionId: store.activeCompanionId(),
      learned: true,
    }
    store.saveSkills([skill, ...store.skills()])
    return `Saved skill “${skill.name}” on this companion.`
  }
  if (name === 'call_mcp' && args.server && args.tool) {
    const { callNamedMcp } = await import('./mcp')
    return callNamedMcp(args.server, args.tool, args.arguments || '{}')
  }
  return `Unknown or incomplete tool call: ${name}`
}

async function browseVisually(controller: BrowserController, userText: string) {
  const page = await controller.readPage()
  const motion = planVisuals(userText, page).filter((a) => a.kind !== 'think')
  for (const action of motion) {
    if (controller.isCancelled()) return
    await controller.playVisual(action)
  }
}

export function starterMessages(): ChatMessage[] {
  return []
}

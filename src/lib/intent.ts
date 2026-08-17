import { parseOpenRequest } from './url'
import { jobFromAsk, stripSkillTag, type Job } from './visualPlan'

export type Intent =
  | { kind: 'help' }
  | { kind: 'open'; url: string; newTab: boolean }
  | { kind: 'search'; query: string }
  | { kind: 'click'; name: string }
  | { kind: 'type'; name: string; value: string }
  | { kind: 'research'; query: string; count: number }
  | { kind: 'hunt'; query: string; count: number }
  | { kind: 'compare' }
  | { kind: 'work'; job: Job }

export function classifyIntent(raw: string): Intent {
  const task = stripSkillTag(raw).trim()
  const lower = task.toLowerCase()

  if (/what can you (help|do)|help me with|what do you do|who are you/.test(lower)) return { kind: 'help' }

  const typed = task.match(/\b(?:type|enter|fill(?:\s+in)?)\s+["']?(.+?)["']?\s+(?:in(?:to)?|as)\s+["']?(.+?)["']?\s*$/i)
  if (typed) return { kind: 'type', value: typed[1].trim(), name: typed[2].trim() }
  const fill = task.match(/\b(?:fill|type)\s+(?:the\s+)?["']?([^"'.,]{2,40}?)["']?\s+(?:with|as)\s+["']?(.+?)["']?\s*$/i)
  if (fill) return { kind: 'type', name: fill[1].trim(), value: fill[2].trim() }

  const click = task.match(
    /\b(?:click|press|tap|hit|open the|follow)\s+(?:the\s+)?["']?([^"'?.]{2,60}?)["']?\s*(?:button|link|cta)?\s*$/i,
  )
  if (click && !parseOpenRequest(task)) return { kind: 'click', name: click[1].replace(/^(the|a|an)\s+/i, '').trim() }

  const opened = parseOpenRequest(task)
  if (opened && /^(open|go to|goto|navigate to|visit|take me to|load|browse|surf|pull up|check out)\b/i.test(lower)) {
    return { kind: 'open', url: opened.url, newTab: opened.newTab }
  }

  const hunt = task.match(
    /\b(?:find(?:\s+me)?|source|research|pull)\s+(\d+|a few)?\s*(.+?)(?:leads?|candidates?|companies|profiles|engineers|roles)?\s*$/i,
  )
  if (
    hunt &&
    /\b(lead|vp |director|candidate|engineer|hiring|icp|series [abc]|linkedin|crunchbase|compan|like this|competitors?|alternatives?)\b/i.test(
      task,
    )
  ) {
    const n = Number(hunt[1])
    return { kind: 'hunt', query: task, count: Number.isFinite(n) && n > 0 ? Math.min(n, 20) : 5 }
  }
  if (/\b(companies like this|like this company|competitors? (of|for|to)|find \d+ companies)\b/i.test(lower)) {
    const n = Number(task.match(/\b(\d{1,2})\b/)?.[1])
    return { kind: 'hunt', query: task, count: Number.isFinite(n) && n > 0 ? Math.min(n, 20) : 5 }
  }

  const research = task.match(/\b(?:research|profile|source)\s+(\d+|a few|these)?\s*(?:companies|sites|pages|candidates|leads)?/i)
  if (research && /sheet|spreadsheet|brief|each|companies|candidates/.test(lower)) {
    const n = Number(research[1])
    return { kind: 'research', query: task, count: Number.isFinite(n) && n > 0 ? Math.min(n, 20) : 3 }
  }

  if (/\b(customers? are saying|social listen|reddit|reviews about|what people think)\b/i.test(task)) {
    return { kind: 'hunt', query: task, count: 8 }
  }

  if (/in parallel|sub-agents?|one agent per/i.test(task)) {
    const n = Number(task.match(/\b(\d{1,2})\b/)?.[1])
    return { kind: 'research', query: task, count: Number.isFinite(n) && n > 0 ? Math.min(n, 20) : 8 }
  }

  if (/compare|all tabs|these tabs|every tab/.test(lower)) return { kind: 'compare' }

  const search = task.match(/\b(?:search(?:\s+the\s+web)?(?:\s+for)?|find me|look up|google)\s+(.+)/i)
  if (search) return { kind: 'search', query: search[1].replace(/[?.!]+$/, '').trim() }

  if (opened && !task.includes(' ')) return { kind: 'open', url: opened.url, newTab: false }

  return { kind: 'work', job: jobFromAsk(raw) }
}

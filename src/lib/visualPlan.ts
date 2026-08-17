import { DEFAULT_SKILLS } from './defaults'
import type { VisualAction } from './types'

export type Job =
  | 'summarize'
  | 'pricing'
  | 'brief'
  | 'outreach'
  | 'leads'
  | 'sheet'
  | 'translate'
  | 'explain'
  | 'compare'
  | 'meeting'
  | 'deck'
  | 'extract'
  | 'listen'
  | 'qualify'
  | 'onepager'
  | 'investor'
  | 'pipeline'
  | 'followup'
  | 'morning'
  | 'general'

type PageBits = { title: string; url: string; text: string }

const SKILL_TAG = /^\[tomato:skill=([a-z0-9-]+)\]\n?/i

export function tagSkillAsk(id: string, prompt: string) {
  return `[tomato:skill=${id}]\n${prompt}`
}

export function stripSkillTag(text: string) {
  return text.replace(SKILL_TAG, '').trim()
}

function clip(s: string, n = 40) {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length <= n ? t : `${t.slice(0, n - 1)}…`
}

function linesOf(page?: PageBits) {
  if (!page?.text) return [] as { text: string; y: number }[]
  const raw = page.text
    .split(/\n+/)
    .map((l) => l.replace(/^[-*#>\d.\s]+/, '').trim())
    .filter((l) => l.length > 8 && !/^(title|url source|warning|markdown content):/i.test(l))
  const n = Math.max(raw.length - 1, 1)
  return raw.slice(0, 48).map((text, i) => ({ text, y: 14 + (i / n) * 70 }))
}

function findLines(lines: { text: string; y: number }[], re: RegExp, limit = 3) {
  return lines.filter((l) => re.test(l.text)).slice(0, limit)
}

export function jobFromAsk(userText: string): Job {
  const tagged = userText.match(SKILL_TAG)
  if (tagged) {
    const id = tagged[1].toLowerCase()
    if (id in JOBS) return id as Job
  }
  const trimmed = stripSkillTag(userText)
  const skill = DEFAULT_SKILLS.find((s) => trimmed === s.prompt || trimmed.startsWith(s.prompt.slice(0, 40)))
  if (skill && skill.id in JOBS) return skill.id as Job

  const t = trimmed.toLowerCase()
  if (/compare|all tabs|these tabs|every tab/.test(t)) return 'compare'
  if (trimmed.length > 180) return 'general'
  if (/pric|billing|cost|quote|\$/.test(t)) return 'pricing'
  if (/outreach|cold email|draft a|write to|linkedin/.test(t)) return 'outreach'
  if (/translat/.test(t)) return 'translate'
  if (/lead list|\bleads\b|people mentioned/.test(t)) return 'leads'
  if (/\bcsv\b|spreadsheet|to sheet/.test(t)) return 'sheet'
  if (/deck|slides?/.test(t)) return 'deck'
  if (/meeting brief|prep for/.test(t)) return 'meeting'
  if (/social listen|customers? are saying|reddit|reviews about/.test(t)) return 'listen'
  if (/qualif/.test(t)) return 'qualify'
  if (/one-pager|one pager/.test(t)) return 'onepager'
  if (/investor update|founder update/.test(t)) return 'investor'
  if (/chase follow-?up|due pipeline/.test(t)) return 'followup'
  if (/morning brief|prep my day/.test(t)) return 'morning'
  if (/prospecting loop|find \d+.*(lead|vp |candidate)/.test(t)) return 'pipeline'
  if (/extract data|pagination|load more/.test(t)) return 'extract'
  if (/compet|one-pager|\bbrief\b/.test(t)) return 'brief'
  if (/explain|jargon/.test(t)) return 'explain'
  if (/summar/.test(t)) return 'summarize'
  return 'general'
}

const JOBS: Record<Job, true> = {
  summarize: true,
  pricing: true,
  brief: true,
  outreach: true,
  leads: true,
  sheet: true,
  translate: true,
  explain: true,
  compare: true,
  meeting: true,
  deck: true,
  extract: true,
  listen: true,
  qualify: true,
  onepager: true,
  investor: true,
  pipeline: true,
  followup: true,
  morning: true,
  general: true,
}

function step(
  kind: VisualAction['kind'],
  x: number,
  y: number,
  label: string,
  extra?: Pick<VisualAction, 'w' | 'h'>,
): VisualAction {
  return { kind, x, y, label, ...extra }
}

export function planVisuals(userText: string, page?: PageBits): VisualAction[] {
  const job = jobFromAsk(userText)
  const lines = linesOf(page)
  const title = page?.title && !/^new tab$/i.test(page.title) ? page.title : lines[0]?.text || 'this page'
  const host = page?.url ? page.url.replace(/^https?:\/\//, '').split('/')[0] : ''
  const prices = findLines(lines, /\$\d|\/mo|per month|per seat|billed|pricing|plan —/i, 4)
  const people = findLines(lines, /\b(ceo|founder|vp|director|customers?:|competitors?:|[A-Z][a-z]+ [A-Z][a-z]+)/, 3)
  const claims = findLines(lines, /.{32,}/, 5)
  const mid = lines[Math.floor(lines.length / 2)]
  const last = lines[Math.max(lines.length - 1, 0)]

  if (job === 'pricing') {
    const spots = prices.length
      ? prices
      : [
          { text: 'plans and prices', y: 56 },
          { text: 'seats and limits', y: 66 },
        ]
    const acts = [
      step('look', 48, 15, `Checking ${clip(title)}`),
      step('scroll', 52, Math.min(spots[0].y - 6, 50), 'Scrolling to pricing'),
    ]
    spots.forEach((s, i) => {
      acts.push(
        step(i === spots.length - 1 ? 'click' : 'highlight', 28 + (i % 3) * 20, s.y, `“${clip(s.text, 34)}”`, {
          w: 26,
          h: 11,
        }),
      )
    })
    acts.push(step('think', 76, 44, 'Building a price table'))
    return acts
  }

  if (job === 'summarize') {
    const a = claims[0] || { text: title, y: 24 }
    const b = claims[1] || mid || { text: 'key points', y: 44 }
    const c = claims[2] || last || { text: 'what to do next', y: 64 }
    return [
      step('look', 46, 14, `Headline: ${clip(title)}`),
      step('look', 32, a.y, clip(a.text)),
      step('look', 60, b.y, clip(b.text)),
      step('highlight', 44, c.y, `Takeaway: ${clip(c.text)}`, { w: 42, h: 16 }),
      step('think', 74, 34, 'Writing 5 takeaways'),
    ]
  }

  if (job === 'outreach') {
    const detail = claims[0] || { text: title, y: 34 }
    return [
      step('look', 26, 15, `Who: ${clip(title)}`),
      step('look', 30, 26, host ? `Site: ${clip(host, 28)}` : 'Reading the hero'),
      step('highlight', 34, detail.y, `PS: ${clip(detail.text)}`, { w: 34, h: 13 }),
      step('think', 84, 28, 'Drafting the email'),
    ]
  }

  if (job === 'compare') {
    const names = title.split(/\s+vs\.?\s+|,\s*/).filter(Boolean)
    return [
      step('look', 16, 22, names[0] ? clip(names[0], 22) : 'This tab'),
      step('look', 84, 22, names[1] ? clip(names[1], 22) : 'Next tab'),
      step('look', 16, 54, 'Source A numbers'),
      step('look', 84, 54, 'Source B numbers'),
      step('think', 50, 38, 'Lining them up'),
    ]
  }

  if (job === 'translate') {
    const block = claims[0] || { text: 'this passage', y: 40 }
    return [
      step('look', 40, 16, `Source: ${clip(title)}`),
      step('highlight', 42, block.y, `“${clip(block.text, 42)}”`, { w: 50, h: 22 }),
      step('think', 72, 36, 'Translating'),
    ]
  }

  if (job === 'leads') {
    const hits = people.length ? people : claims.slice(0, 3)
    const acts = [step('look', 28, 15, `Mining ${clip(title)}`)]
    hits.forEach((s, i) => {
      acts.push(step('highlight', 26 + (i % 3) * 18, s.y, clip(s.text, 32), { w: 28, h: 11 }))
    })
    acts.push(step('think', 74, 42, 'Building the lead list'))
    return acts
  }

  if (job === 'sheet') {
    const row = prices[0] || claims[1] || { text: 'the table', y: 56 }
    return [
      step('look', 34, 16, `Data on ${clip(title)}`),
      step('scroll', 50, 48, 'Finding the table'),
      step('highlight', 48, row.y, `Rows: ${clip(row.text)}`, { w: 46, h: 18 }),
      step('click', 54, Math.min(row.y + 8, 76), 'Selecting cells'),
      step('think', 76, 46, 'Writing CSV'),
    ]
  }

  if (job === 'deck') {
    const beats = [title, claims[0]?.text, claims[1]?.text, last?.text].filter(Boolean) as string[]
    const ys = [16, 34, 52, 68]
    return [
      ...beats.slice(0, 4).map((b, i) => step('look', 30 + (i % 2) * 22, ys[i], `Slide ${i + 1}: ${clip(b, 26)}`)),
      step('think', 76, 40, 'Laying out slides'),
    ]
  }

  if (job === 'brief') {
    const pos = claims[0] || { text: title, y: 30 }
    const gap = people[0] || last || { text: 'open questions', y: 62 }
    return [
      step('look', 28, 15, `Company: ${clip(title)}`),
      step('scroll', 46, 42, 'Product and ICP'),
      step('highlight', 38, pos.y, clip(pos.text), { w: 36, h: 13 }),
      step('highlight', 54, gap.y, clip(gap.text), { w: 30, h: 12 }),
      step('think', 74, 38, 'Writing the one-pager'),
    ]
  }

  if (job === 'explain') {
    const jargon = claims[0] || { text: title, y: 36 }
    return [
      step('look', 44, 15, clip(title)),
      step('highlight', 46, jargon.y, `Unpacking: ${clip(jargon.text)}`, { w: 44, h: 18 }),
      step('think', 70, 36, 'Explaining simply'),
    ]
  }

  if (job === 'meeting') {
    const care = claims[0] || { text: title, y: 38 }
    return [
      step('look', 30, 15, `Prep: ${clip(title)}`),
      step('highlight', 40, care.y, clip(care.text), { w: 34, h: 14 }),
      step('think', 78, 32, 'Questions and objections'),
    ]
  }

  const focus = claims[0] || { text: title, y: 36 }
  return [
    step('look', 40, 15, clip(title)),
    step('scroll', 50, Math.min((focus.y || 40) + 6, 54), host ? `On ${clip(host, 28)}` : 'Reading further'),
    step('highlight', 44, focus.y, clip(focus.text), { w: 38, h: 15 }),
    step('think', 74, 38, 'Drafting'),
  ]
}

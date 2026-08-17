import { fetchReadable, searchWeb } from './page'
import { hostKey } from './embed'
import type { Playbook } from './playbook'

export type ResearchRow = {
  title: string
  url: string
  text: string
  line: string
}

const SKIP_HOSTS = /^(duckduckgo\.|google\.|bing\.|youtube\.|facebook\.|pinterest\.|instagram\.|tiktok\.)/i

export function huntQuery(book: Playbook, task: string) {
  const q = task.replace(/^(find me|find|source|research|look up|summarize what)\s+/i, '').trim()
  if (book.id === 'vine') return `${q} company OR startup OR CRM`
  if (book.id === 'harvest') return `${q} hiring OR engineer OR profile`
  if (book.id === 'canopy') return `${q} vendor OR status OR docs`
  if (book.id === 'pulp') return `${q} pricing OR list OR directory`
  if (book.id === 'shade') return `${q} competitor OR alternative OR review OR G2`
  return q
}

function keepHit(url: string, seenHost: Set<string>, seenUrl: Set<string>) {
  const host = hostKey(url)
  if (!url.startsWith('http')) return false
  if (SKIP_HOSTS.test(host)) return false
  if (seenUrl.has(url.replace(/\/$/, ''))) return false
  if (seenHost.has(host)) return false
  seenUrl.add(url.replace(/\/$/, ''))
  seenHost.add(host)
  return true
}

async function searchMany(query: string, n: number) {
  const seenHost = new Set<string>()
  const seenUrl = new Set<string>()
  const out: { title: string; url: string }[] = []
  const queries = [query, `${query} list`, `${query} reviews alternatives`]
  for (const q of queries) {
    const batch = await searchWeb(q)
    for (const r of batch) {
      if (!keepHit(r.url, seenHost, seenUrl)) continue
      out.push(r)
      if (out.length >= n) return out
    }
  }
  return out
}

function oneLine(text: string, title: string) {
  const lines = text.split('\n').map((l) => l.replace(/^[#>*\s-]+/, '').replace(/^!\[.*?\]:?/, '').trim())
  const hit = lines.find(
    (l) =>
      l.length > 40 &&
      l.length < 220 &&
      !/^!image\s*\d|^image\s*\d|last updated|skip to content|jump to|cookie|sign in/i.test(l) &&
      !/^https?:/i.test(l),
  )
  return (hit || title).slice(0, 180)
}

export async function parallelResearch(
  query: string,
  count: number,
  onSpawn?: (i: number, n: number, title: string, url: string, status: 'running' | 'done') => void,
): Promise<ResearchRow[]> {
  const n = Math.max(1, Math.min(count, 20))
  const hits = await searchMany(query, n)
  const slice = hits.slice(0, n)
  return Promise.all(
    slice.map(async (h, i) => {
      onSpawn?.(i, slice.length, h.title, h.url, 'running')
      const page = await fetchReadable(h.url)
      const line = oneLine(page.text, page.title || h.title)
      onSpawn?.(i, slice.length, h.title, h.url, 'done')
      return { title: page.title || h.title, url: h.url, text: page.text, line }
    }),
  )
}

export function researchSheet(query: string, rows: ResearchRow[]) {
  const table = [
    '| # | Source | One line | URL |',
    '| --- | --- | --- | --- |',
    ...rows.map(
      (r, i) =>
        `| ${i + 1} | ${r.title.replace(/\|/g, '/')} | ${r.line.replace(/\|/g, '/')} | ${r.url.replace(/^https?:\/\//, '')} |`,
    ),
  ].join('\n')
  return [
    `# Research · ${query}`,
    `${rows.length} unique sources in parallel`,
    '',
    table,
    '',
    rows.length
      ? '_Public web only — not a logged-in LinkedIn session. Approve before anything is sent._'
      : '_No unique public sources. Try a tighter query._',
  ].join('\n')
}

export function namedCompanies(task: string, pageText = '') {
  const listed = task.match(/(?:brief|research|compare|competitors?)\s+(?:on|of|for)?\s*(.+)$/i)
  if (listed) {
    const parts = listed[1]
      .split(/\s*,\s*|\s+and\s+|\s+vs\.?\s+/i)
      .map((s) =>
        s
          .replace(/^(our|the|top\s+\d+|competitors?|alternatives?)\s+/i, '')
          .replace(/[?.!]+$/g, '')
          .trim(),
      )
      .filter((s) => s.length > 1 && s.length < 48 && !/^(on|of|for|this|page)$/i.test(s))
    if (parts.length >= 2) return parts.slice(0, 5)
  }
  const quoted = [...task.matchAll(/[“"]([^"]{2,40})[”"]/g)].map((m) => m[1])
  if (quoted.length >= 2) return quoted.slice(0, 5)
  const fromPage = pageText.match(/competitors?(?: mentioned)?:\s*([^\n]+)/i)
  if (fromPage) {
    return fromPage[1]
      .split(/,| and /)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5)
  }
  return []
}

export type CompanyBrief = {
  name: string
  url: string
  product: string
  pricing: string
  positioning: string
  reviews: string
  sources: { title: string; url: string }[]
}

export async function companyResearch(
  names: string[],
  onSpawn?: (i: number, n: number, title: string, url: string, status: 'running' | 'done') => void,
): Promise<CompanyBrief[]> {
  const slice = names.slice(0, 5)
  return Promise.all(
    slice.map(async (name, i) => {
      onSpawn?.(i, slice.length, name, '', 'running')
      const hits = await searchWeb(`${name} official site pricing reviews`)
      const picked: { title: string; url: string }[] = []
      const seen = new Set<string>()
      for (const h of hits) {
        const host = hostKey(h.url)
        if (SKIP_HOSTS.test(host) || seen.has(host) || !h.url.startsWith('http')) continue
        seen.add(host)
        picked.push(h)
        if (picked.length >= 3) break
      }
      const pages = await Promise.all(picked.map((h) => fetchReadable(h.url).then((p) => ({ ...h, text: p.text, title: p.title || h.title }))))
      const blob = pages.map((p) => p.text).join('\n')
      onSpawn?.(i, slice.length, name, pages[0]?.url || '', 'done')
      return {
        name,
        url: pages[0]?.url || '',
        product: oneLine(blob, name),
        pricing: priceLine(blob),
        positioning: posLine(blob, name),
        reviews: reviewLine(blob),
        sources: pages.map((p) => ({ title: p.title, url: p.url })),
      }
    }),
  )
}

export function companySheet(briefs: CompanyBrief[]) {
  const table = [
    '| Company | Product | Pricing signal | Positioning | Reviews | Sources |',
    '| --- | --- | --- | --- | --- | --- |',
    ...briefs.map((b) => {
      const src = b.sources.map((s) => s.url.replace(/^https?:\/\//, '').split('/')[0]).join(', ')
      return `| ${cell(b.name)} | ${cell(b.product)} | ${cell(b.pricing)} | ${cell(b.positioning)} | ${cell(b.reviews)} | ${cell(src)} |`
    }),
  ].join('\n')
  return [
    '# Competitive brief',
    `${briefs.length} companies · one reader each · dated ${new Date().toISOString().slice(0, 10)}`,
    '',
    table,
    '',
    ...briefs.flatMap((b) => [
      `## ${b.name}`,
      b.url ? b.url : '',
      `- Product: ${b.product}`,
      `- Pricing: ${b.pricing}`,
      `- Positioning: ${b.positioning}`,
      `- Reviews: ${b.reviews}`,
      ...b.sources.map((s) => `- Source: ${s.title} — ${s.url}`),
      '',
    ]),
    '_Cite these URLs. Numbers not on a source are unknown, not zero._',
  ].join('\n')
}

function priceLine(text: string) {
  const hit = text.split('\n').find((l) => /\$\d|\/mo|per month|free plan|enterprise/i.test(l) && l.length < 180)
  return (hit || 'No public price on these pages').replace(/\|/g, '/').trim().slice(0, 160)
}

function posLine(text: string, name: string) {
  const token = name.split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const hit = text
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 40 && l.length < 200 && (token ? new RegExp(token, 'i').test(l) : true))
  return (hit || oneLine(text, name)).slice(0, 160)
}

function reviewLine(text: string) {
  const hit = text.split('\n').find((l) => /g2|capterra|reddit|review|customers? say/i.test(l) && l.length < 180)
  return (hit || 'No review snippet in these fetches').replace(/\|/g, '/').trim().slice(0, 160)
}

function cell(s: string) {
  return s.replace(/\|/g, '/').replace(/\n/g, ' ').slice(0, 120)
}

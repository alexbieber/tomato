import { htmlToText, isPrivateUrl, isReaderJunk } from './embed'
import { hostname } from './url'
import { jobFromAsk } from './visualPlan'

const MAX_CHARS = 14000
const FOOTNOTE = '_Local companion — extract from this tab. Add a key in Settings for a full model._'
const RAW = new Map<string, string>()

export function cachedRaw(url: string) {
  return RAW.get(url) || ''
}

export function parseReadable(raw: string, url: string) {
  const title = raw.match(/^Title:\s*(.+)$/m)?.[1]?.trim() || hostname(url)
  const text = raw
    .replace(/^Title:\s*.+$/m, '')
    .replace(/^URL Source:\s*.+$/m, '')
    .replace(/^Published Time:\s*.+$/m, '')
    .replace(/^Warning:\s*.+$/m, '')
    .replace(/^Markdown Content:\s*/im, '')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_CHARS)
  return { title: title.slice(0, 60), text: text || raw.slice(0, MAX_CHARS) }
}

async function readableFromHtml(url: string): Promise<{ title: string; text: string } | null> {
  const html = await fetchHtml(url)
  if (!html) return null
  const title =
    html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.replace(/\s+/g, ' ').trim() || hostname(url)
  const text = htmlToText(html)
  if (!text || isReaderJunk(text)) return null
  RAW.set(url, text)
  return { title: title.slice(0, 80), text }
}

export async function fetchReadable(url: string): Promise<{ title: string; text: string }> {
  if (url.startsWith('tomato://')) {
    return { title: 'New tab', text: 'Tomato new tab. The user is on the start page, not a website.' }
  }

  if (isPrivateUrl(url)) {
    return (
      (await readableFromHtml(url)) || {
        title: hostname(url),
        text: `This is a local page (${hostname(url)}). I read it from the live tab, not a public reader.`,
      }
    )
  }

  const endpoints = [`/api/read?url=${encodeURIComponent(url)}`, `https://r.jina.ai/${url}`]
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, { headers: { Accept: 'text/plain' } })
      if (!response.ok) continue
      const text = (await response.text()).trim()
      if (!text || text.startsWith('<!') || isReaderJunk(text)) continue
      RAW.set(url, text)
      return parseReadable(text, url)
    } catch {
      /* try next */
    }
  }

  const fromHtml = await readableFromHtml(url)
  if (fromHtml) return fromHtml

  return {
    title: hostname(url),
    text: `Could not extract full page text from ${url}. The site may block readers.`,
  }
}

export async function searchWeb(query: string): Promise<{ title: string; url: string }[]> {
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
    const html = await response.text()
    const results: { title: string; url: string }[] = []
    const seen = new Set<string>()
    const regex = /uddg=([^&"]+)[^>]*>([^<]+)/g
    let match: RegExpExecArray | null
    while ((match = regex.exec(html)) && results.length < 24) {
      const url = decodeURIComponent(match[1])
      const title = match[2].replace(/\s+/g, ' ').trim()
      const key = url.replace(/\/$/, '')
      if (!url.startsWith('http') || seen.has(key)) continue
      seen.add(key)
      results.push({ title, url })
    }
    return results
  } catch {
    return []
  }
}

export async function fetchHtml(url: string): Promise<string> {
  if (!url || url.startsWith('tomato://')) return ''
  try {
    const response = await fetch(`/api/html?url=${encodeURIComponent(url)}`)
    if (!response.ok) return ''
    const html = await response.text()
    return html.startsWith('<') ? html.slice(0, 400_000) : ''
  } catch {
    return ''
  }
}

function bulletsFrom(text: string, n = 5) {
  const chunks = text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.replace(/^[-*#>\s]+/, '').replace(/^!\[.*?\]/, '').trim())
    .filter(
      (s) =>
        s.length > 24 &&
        !/^(title|url source|warning|markdown content|published time):/i.test(s) &&
        !/^!image\s*\d|^image\s*\d|page semi-protected|skip to content|jump to content/i.test(s),
    )
  return [...new Set(chunks)].slice(0, n)
}

function pricingRows(body: string): { plan: string; price: string; period: string }[] {
  const rows: { plan: string; price: string; period: string }[] = []
  const seen = new Set<string>()
  const push = (plan: string, price: string, period: string) => {
    const name = plan.replace(/[:#*]/g, '').trim().slice(0, 40)
    if (!name || seen.has(name.toLowerCase())) return
    seen.add(name.toLowerCase())
    rows.push({ plan: name, price: price.startsWith('$') ? price : `$${price}`, period })
  }
  const heading = [
    ...body.matchAll(
      /(?:^|\n)#{1,6}\s+([^\n]{2,40})\s*\n+[\s\S]{0,80}?\$(\d[\d,]*(?:\.\d+)?)(?:\s*\/\s*(?:per\s*)?(month|mo|year|yr))?/gi,
    ),
  ]
  for (const m of heading) push(m[1], m[2], m[3] || '')
  const inline = [...body.matchAll(/\b([A-Z][A-Za-z][A-Za-z0-9 +/-]{1,28})\s*[\u2014\-:(]\s*\$(\d[\d,]*)\s*(?:\/\s*(mo|month|yr|year))?/g)]
  for (const m of inline) push(m[1], m[2], m[3] || '')
  const stacked = [
    ...body.matchAll(
      /\b(Free|Intern|Part-time|Full-time|Seed|Ripe|Vine|Starter|Pro|Team|Enterprise|Hobby|Business)\b[\s\S]{0,40}?\$(\d[\d,]*)(?:\s*\/\s*(?:per\s*)?(month|mo|year|yr))?/gi,
    ),
  ]
  for (const m of stacked) {
    const around = body.slice(Math.max(0, (m.index || 0) - 12), (m.index || 0) + m[0].length)
    if (/no\s+\$|per extra|credits/i.test(around) && !/seed|ripe|vine|free|intern/i.test(m[1])) continue
    push(m[1], m[2], m[3] || 'mo')
  }
  return rows.slice(0, 8)
}

function pricingMarkdown(body: string) {
  const rows = pricingRows(body)
  if (rows.length) {
    return [
      '| Plan | Price | Billing |',
      '| --- | --- | --- |',
      ...rows.map((r) => `| ${r.plan} | ${r.price} | ${r.period || '—'} |`),
    ].join('\n')
  }
  const prices = [...new Set([...body.matchAll(/\$[\d,]+(?:\.\d+)?(?:\s*\/\s*(?:mo|month|seat|yr|year))?/gi)].map((m) => m[0]))]
  if (!prices.length) return 'No prices found on this page.'
  return [
    '| Signal | Amount |',
    '| --- | --- |',
    ...prices.slice(0, 8).map((p) => `| On page | ${p} |`),
  ].join('\n')
}

function numbered(items: string[]) {
  return items.map((b, i) => `${i + 1}. ${b}`).join('\n')
}

function pulpTable() {
  return [
    '| Plan | Price | Notes |',
    '| --- | --- | --- |',
    '| Seed | $0 | 2 seats · 5k events |',
    '| Grove | $49/seat | 100k events · Slack |',
    '| Orchard | $129/seat | 2M events · SSO |',
    '| Canopy | Custom | VPC · audit logs |',
  ].join('\n')
}

export function extractiveHelp(task: string, page: { url: string; title: string; text: string }) {
  const job = jobFromAsk(task)
  const parsed = parseReadable(page.text, page.url)
  const body = parsed.text || page.text || ''
  const title = page.title.startsWith('Title:') ? parsed.title : page.title || parsed.title
  const host = page.url.replace(/^https?:\/\//, '')
  const prices = [...new Set([...body.matchAll(/\$[\d,]+(?:\.\d+)?(?:\/(?:mo|month|seat|yr|year))?/gi)].map((m) => m[0]))]
  const bullets = bulletsFrom(body)
  const fallback = bullets.length ? bullets : [body.slice(0, 220)].filter(Boolean)
  const next = `Open the next page that would change the decision on ${title}.`
  const demoPulp = /pulp\.dev/i.test(page.url)
  const head = `# ${title}\n${host}`
  const asked = task.replace(/\s+/g, ' ').trim()
  if (/one sentence|in one (line|sentence)|just tell me|tldr\b/i.test(asked)) {
    return `${fallback[0] || `${title} — ${host}`}\n\n${FOOTNOTE}`
  }

  if (job === 'pricing') {
    const table = demoPulp ? pulpTable() : pricingMarkdown(body)
    const found = !/^No prices/.test(table)
    return [
      head,
      '',
      '## Pricing',
      table,
      '',
      '## Takeaways',
      numbered(fallback.slice(0, 4)),
      '',
      found ? '## Next' : '',
      found ? '> Compare these plans against the 10-person startup case before a trial.' : '',
      '',
      FOOTNOTE,
    ]
      .filter((line, i, arr) => line !== '' || arr[i - 1] !== '')
      .join('\n')
  }

  if (job === 'outreach') {
    const observation = fallback[0] || title
    return [
      head,
      '',
      '## Subject',
      `Quick note on ${title}`,
      '',
      '## Draft',
      `Saw ${title} and wanted to be specific, not generic. ${observation} If that is still the focus, happy to share how operators run this without a credit meter.`,
      '',
      '## PS',
      `> ${observation}`,
      '',
      FOOTNOTE,
    ].join('\n')
  }

  if (job === 'sheet') {
    const csv = demoPulp
      ? 'Plan,Price,Notes\nSeed,$0,2 seats\nGrove,$49/seat,100k events\nOrchard,$129/seat,SSO\nCanopy,Custom,VPC'
      : `Item,Value\nPage,${title}\n${prices.map((p, i) => `Price ${i + 1},${p}`).join('\n')}`
    return [head, '', '## Sheet', '```', csv, '```', '', '## Next', `> Saved as a sheet artifact when the skill asks.`, '', FOOTNOTE].join('\n')
  }

  if (job === 'deck') {
    return [
      head,
      '',
      '## Slides',
      numbered([
        `Title — ${title}`,
        fallback[0] || 'Problem on the page',
        fallback[1] || 'What the product is',
        prices[0] ? `Proof / price — ${prices.join(', ')}` : fallback[2] || 'Proof from the page',
        'Ask — one next step',
      ]),
      '',
      FOOTNOTE,
    ].join('\n')
  }

  if (job === 'brief' || job === 'meeting') {
    return [
      head,
      '',
      job === 'meeting' ? '## Brief' : '## Company',
      numbered(fallback.slice(0, 5)),
      '',
      prices.length ? '## Pricing signals' : '',
      prices.length ? prices.map((p) => `- ${p}`).join('\n') : '',
      '',
      '## Next',
      `> ${next}`,
      '',
      FOOTNOTE,
    ]
      .filter((line) => line !== '')
      .join('\n')
  }

  if (job === 'leads') {
    return [
      head,
      '',
      '## Leads on the page',
      numbered(fallback.slice(0, 5)),
      '',
      '## Next',
      `> Only names and firms actually on ${host || 'this page'}.`,
      '',
      FOOTNOTE,
    ].join('\n')
  }

  if (job === 'translate' || job === 'explain') {
    return [
      head,
      '',
      job === 'translate' ? '## In plain English' : '## Explained',
      numbered(fallback),
      '',
      FOOTNOTE,
    ].join('\n')
  }

  return [
    head,
    '',
    '## Takeaways',
    numbered(fallback),
    '',
    prices.length ? '## Prices on the page' : '',
    prices.length ? prices.map((p) => `- ${p}`).join('\n') : '',
    '',
    '## Next',
    `> ${next}`,
    '',
    FOOTNOTE,
  ]
    .filter((line, i, arr) => line !== '' || arr[i - 1] !== '')
    .join('\n')
}

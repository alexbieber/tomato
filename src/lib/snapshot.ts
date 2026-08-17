import type { PageSnapshot, PageTarget } from './types'
import { cachedRaw } from './page'
import { hostname } from './url'

const RISKY =
  /\b(sign[\s-]?up|create account|register|subscribe|buy now|purchase|checkout|pay now|delete|send|submit|place order|i agree|inmail|send invitation)\b/i

export function isRiskyLabel(name: string, href = '') {
  const label = name.replace(/\s+/g, ' ').trim()
  if (/^(connect|message|follow|invite|apply|send|share)$/i.test(label)) return true
  return RISKY.test(label) || RISKY.test(href)
}

export function matchTarget(targets: PageTarget[], needle: string): PageTarget | undefined {
  const q = needle.trim().toLowerCase().replace(/^e\d+$/i, needle.trim())
  const byId = targets.find((t) => t.id.toLowerCase() === needle.trim().toLowerCase())
  if (byId) return byId
  const exact = targets.find((t) => t.name.toLowerCase() === q)
  if (exact) return exact
  const starts = targets.find((t) => t.name.toLowerCase().startsWith(q) || q.startsWith(t.name.toLowerCase()))
  if (starts) return starts
  return targets.find((t) => t.name.toLowerCase().includes(q) || (t.href || '').toLowerCase().includes(q))
}

export function formatSnapshot(snap: PageSnapshot) {
  const lines = snap.targets.slice(0, 36).map((t) => {
    const href = t.href ? ` → ${t.href}` : ''
    const risk = t.risky ? ' [needs approval]' : ''
    return `[${t.id}] ${t.kind} “${t.name}”${href}${risk}`
  })
  return [
    `URL: ${snap.url}`,
    `Title: ${snap.title}`,
    '',
    'Interactive elements (click / type these ids or names):',
    lines.length ? lines.join('\n') : '(none detected)',
    '',
    'Text:',
    snap.text.slice(0, 7000),
  ].join('\n')
}

export function targetsFromMarkdown(raw: string, base: string): PageTarget[] {
  const out: PageTarget[] = []
  const seen = new Set<string>()
  const re = /\[([^\]]{1,80})\]\((https?:[^)\s]+)\)/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(raw)) && out.length < 40) {
    const name = match[1].replace(/\s+/g, ' ').trim()
    const href = match[2]
    if (!name || /^(img|image|here)$/i.test(name)) continue
    const key = `${name.toLowerCase()}|${href}`
    if (seen.has(key)) continue
    seen.add(key)
    const i = out.length
    out.push({
      id: `e${i + 1}`,
      kind: 'link',
      name,
      href,
      x: 22 + (i % 3) * 28,
      y: 16 + Math.floor(i / 3) * 10,
      risky: isRiskyLabel(name, href),
    })
  }
  if (!out.length && base && !base.startsWith('tomato://')) {
    out.push({
      id: 'e1',
      kind: 'heading',
      name: hostname(base),
      href: base,
      x: 48,
      y: 16,
      risky: false,
    })
  }
  return out
}

export function targetsFromHtml(html: string, base: string): PageTarget[] {
  if (typeof DOMParser === 'undefined') return []
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const nodes = [
      ...doc.querySelectorAll('a[href], button, [role="button"], input, textarea, select'),
    ] as HTMLElement[]
    const out: PageTarget[] = []
    const seen = new Set<string>()
    nodes.forEach((el) => {
      if (out.length >= 40) return
      const name = (
        el.getAttribute('aria-label') ||
        el.getAttribute('placeholder') ||
        el.getAttribute('name') ||
        el.textContent ||
        el.getAttribute('value') ||
        el.tagName
      )
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80)
      if (!name) return
      const href = el.tagName === 'A' ? new URL(el.getAttribute('href') || '', base).href : undefined
      const kind: PageTarget['kind'] =
        el.tagName === 'A' ? 'link' : /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ? 'input' : 'button'
      const key = `${kind}|${name.toLowerCase()}|${href || ''}`
      if (seen.has(key)) return
      seen.add(key)
      const i = out.length
      out.push({
        id: `e${i + 1}`,
        kind,
        name,
        href,
        x: 20 + (i % 4) * 20,
        y: 14 + Math.floor(i / 4) * 9,
        risky: isRiskyLabel(name, href || ''),
      })
    })
    return out
  } catch {
    return []
  }
}

export function mergeTargets(primary: PageTarget[], extra: PageTarget[]): PageTarget[] {
  const out = [...primary]
  const seen = new Set(primary.map((t) => `${t.kind}|${t.name.toLowerCase()}|${t.href || ''}`))
  for (const t of extra) {
    const key = `${t.kind}|${t.name.toLowerCase()}|${t.href || ''}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ ...t, id: `e${out.length + 1}` })
  }
  return out.slice(0, 48)
}

export function snapshotFromPage(
  page: { url: string; title: string; text: string },
  html?: string,
  dom?: PageTarget[],
): PageSnapshot {
  const md = targetsFromMarkdown(cachedRaw(page.url) || page.text, page.url)
  const fromHtml = html ? targetsFromHtml(html, page.url) : []
  let targets = mergeTargets(dom?.length ? dom : fromHtml, md)
  if (!targets.length) targets = md
  targets = targets.map((t) => ({ ...t, risky: t.risky || isRiskyLabel(t.name, t.href || '') }))
  return {
    url: page.url,
    title: page.title,
    text: page.text,
    targets,
  }
}

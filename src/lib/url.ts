import { NEW_TAB } from './defaults'

export function normalizeInput(raw: string): string {
  const value = raw.trim()
  if (!value) return NEW_TAB
  if (value.startsWith('tomato://')) return value
  if (/^https?:\/\//i.test(value)) return value
  const looksLikeUrl = /^(localhost(:\d+)?|\S+\.\S+)/i.test(value) && !value.includes(' ')
  if (looksLikeUrl) return `https://${value}`
  return `https://html.duckduckgo.com/html/?q=${encodeURIComponent(value)}`
}

export function displayUrl(url: string) {
  if (url === NEW_TAB || url.startsWith('tomato://')) return ''
  try {
    const parsed = new URL(url)
    return `${parsed.host}${parsed.pathname}${parsed.search}`.replace(/\/$/, '')
  } catch {
    return url
  }
}

export function parseOpenRequest(raw: string): { url: string; newTab: boolean } | null {
  const t = raw.trim()
  if (!t) return null
  const newTab = /\bnew tab\b/i.test(t)
  const command = t.match(
    /\b(?:open(?:\s+up)?|go\s+to|goto|navigate\s+to|visit|take\s+me\s+to|load|browse|surf|pull\s+up|check\s+out)\s+(?:the\s+(?:site|page|url)\s+)?(?:at\s+)?["']?([^\s,"']+)/i,
  )
  if (command) {
    const target = command[1].replace(/[.,);!'"]+$/g, '')
    if (/^(this|it|page|tab|chat|here|that|them|site|up|me)$/i.test(target)) return null
    if (!target.includes('.') && !/^https?:\/\//i.test(target) && target !== 'localhost') return null
    return { url: normalizeInput(target), newTab }
  }
  if (/^(https?:\/\/\S+|[a-z0-9-]+(?:\.[a-z0-9-]+)+[^\s]*)$/i.test(t) && !t.includes(' ')) {
    return { url: normalizeInput(t), newTab: false }
  }
  return null
}

export function hostname(url: string) {
  if (url === NEW_TAB) return 'new tab'
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

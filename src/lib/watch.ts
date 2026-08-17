import type { WatchItem } from './types'
import { fetchReadable } from './page'

function fingerprint(text: string) {
  let h = 0
  const slice = text.slice(0, 8000)
  for (let i = 0; i < slice.length; i++) h = (Math.imul(31, h) + slice.charCodeAt(i)) | 0
  return String(h)
}

export async function checkWatch(item: WatchItem): Promise<WatchItem> {
  try {
    const page = await fetchReadable(item.url)
    const next = fingerprint(page.text)
    const changed = Boolean(item.fingerprint) && next !== item.fingerprint
    return {
      ...item,
      title: page.title || item.title,
      fingerprint: next,
      lastChecked: Date.now(),
      changed,
    }
  } catch {
    return { ...item, lastChecked: Date.now() }
  }
}

export async function checkDueWatches(items: WatchItem[]) {
  const out: WatchItem[] = []
  for (const item of items) {
    if (!item.enabled) {
      out.push(item)
      continue
    }
    if (item.lastChecked && Date.now() - item.lastChecked < 5 * 60 * 1000) {
      out.push(item)
      continue
    }
    out.push(await checkWatch(item))
  }
  return out
}

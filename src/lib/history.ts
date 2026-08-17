import { store } from './storage'
import type { Bookmark, HistoryEntry, Tab } from './types'

export function pushHistory(tab: Tab) {
  if (!tab.url || tab.url.startsWith('tomato://')) return
  const entry: HistoryEntry = {
    id: `${tab.id}_${Date.now()}`,
    url: tab.url,
    title: tab.title || tab.url,
    visitedAt: Date.now(),
  }
  const next = [entry, ...store.history().filter((h) => h.url !== tab.url)].slice(0, 200)
  store.saveHistory(next)
}

export function toggleBookmark(tab: Tab): Bookmark[] {
  const current = store.bookmarks()
  const exists = current.find((b) => b.url === tab.url)
  const next = exists
    ? current.filter((b) => b.url !== tab.url)
    : [{ id: tab.id, url: tab.url, title: tab.title || tab.url }, ...current]
  store.saveBookmarks(next)
  return next
}

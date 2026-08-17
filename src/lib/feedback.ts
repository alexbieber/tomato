import { store } from './storage'
import { uid } from './cn'

export function captureFeedback(text: string, companionId: string) {
  const t = text.trim()
  const hit = t.match(
    /^(?:next time|from now on|remember(?: that)?|please remember|i prefer|always|don't|do not)\b[:,]?\s*(.+)/i,
  )
  if (!hit) return null
  const body = hit[1].replace(/[.!]+$/, '').trim()
  if (body.length < 4) return null
  const item = {
    id: uid('mem'),
    title: 'Preference',
    body,
    updatedAt: Date.now(),
    companionId,
    path: 'preferences.md',
  }
  store.saveMemory([item, ...store.memory()])
  return item
}

export function memoryFor(companionId: string) {
  return store.memory().filter((m) => !m.companionId || m.companionId === companionId)
}

export function skillsFor(companionId: string) {
  const all = store.skills()
  const mine = all.filter((s) => s.companionId === companionId)
  const shared = all.filter((s) => !s.companionId)
  return [...mine, ...shared]
}

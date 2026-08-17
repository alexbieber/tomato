import { uid } from './cn'
import { store } from './storage'
import type { PipelineChannel, PipelineFit, PipelineKind, PipelineRecord, PipelineStatus } from './types'

const DAY = 24 * 60 * 60 * 1000

export function pipelineAll(): PipelineRecord[] {
  return store.pipeline()
}

export function duePipeline(now = Date.now()) {
  return store.pipeline().filter((r) => r.channel !== 'skip' && r.nextTouchAt && r.nextTouchAt <= now && r.status !== 'waiting')
}

export function upsertPipeline(partial: Omit<PipelineRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) {
  const now = Date.now()
  const all = store.pipeline()
  const existing = partial.id
    ? all.find((r) => r.id === partial.id)
    : all.find((r) => r.sourceUrl === partial.sourceUrl && r.company === partial.company)
  const record: PipelineRecord = existing
    ? { ...existing, ...partial, id: existing.id, createdAt: existing.createdAt, updatedAt: now }
    : {
        ...partial,
        id: uid('pipe'),
        createdAt: now,
        updatedAt: now,
      }
  const next = existing ? all.map((r) => (r.id === record.id ? record : r)) : [record, ...all]
  store.savePipeline(next.slice(0, 200))
  return record
}

export function markPipeline(id: string, patch: Partial<Pick<PipelineRecord, 'status' | 'draft' | 'nextTouchAt' | 'note' | 'channel'>>) {
  const all = store.pipeline()
  const next = all.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: Date.now() } : r))
  store.savePipeline(next)
  return next.find((r) => r.id === id)
}

export function followUpDates(from = Date.now()) {
  return { day5: from + 5 * DAY, day14: from + 14 * DAY }
}

export function scheduleFollowUps(record: PipelineRecord, companionId: string) {
  const { day5, day14 } = followUpDates()
  markPipeline(record.id, { nextTouchAt: day5, status: record.status === 'sent' ? 'sent' : 'drafted' })
  const routines = store.routines()
  const prompt = `Chase follow-up with ${record.name} at ${record.company}. Draft a bump from the pipeline note. Do not send.`
  const add = (when: number, label: string) => {
    if (routines.some((r) => r.prompt === prompt && r.runAt === when)) return
    routines.unshift({
      id: uid('rt'),
      name: `${label} · ${record.company}`.slice(0, 48),
      cadence: label,
      skillId: '',
      prompt,
      enabled: true,
      companionId,
      runAt: when,
    })
  }
  add(day5, 'In 5 days')
  add(day14, 'In 14 days')
  store.saveRoutines(routines)
}

export function ensureChaseRoutine(companionId: string) {
  const routines = store.routines()
  if (routines.some((r) => /chase follow-?ups/i.test(r.prompt) || /chase follow-?ups/i.test(r.name))) return
  store.saveRoutines([
    {
      id: uid('rt'),
      name: 'Chase follow-ups',
      cadence: 'Weekdays 8:00',
      skillId: '',
      prompt: 'Chase follow-ups from the pipeline. Draft bumps. Do not send.',
      enabled: true,
      companionId,
    },
    ...routines,
  ])
}

export function pipelineSheet(rows: PipelineRecord[]) {
  const header = '| Account | Role | Fit | Channel | Status | Next touch | Source |'
  const sep = '| --- | --- | --- | --- | --- | --- | --- |'
  const body = rows.map((r) => {
    const next = r.nextTouchAt ? new Date(r.nextTouchAt).toLocaleDateString() : '—'
    const host = r.sourceUrl.replace(/^https?:\/\//, '').split('/')[0]
    return `| ${esc(r.company || r.name)} | ${esc(r.role || r.name)} | ${r.fit} | ${r.channel} | ${r.status} | ${next} | ${esc(host)} |`
  })
  return [header, sep, ...body].join('\n')
}

export function icpFromMemory(companionId: string) {
  const mem = store.memory().filter((m) => !m.companionId || m.companionId === companionId)
  const hit = mem.find((m) => /icp|customer|persona|who we sell/i.test(`${m.title} ${m.path} ${m.body}`))
  return (hit?.body || mem.find((m) => m.path === 'preferences.md')?.body || '').slice(0, 400)
}

export function inferChannel(url: string, text: string): PipelineChannel {
  const blob = `${url} ${text}`.toLowerCase()
  if (/linkedin\.com\/in\//.test(blob)) return 'connection'
  if (/linkedin\.com/.test(blob)) return 'dm'
  if (/inmail/.test(blob)) return 'inmail'
  if (/mailto:|@|contact@|hello@|sales@/.test(blob)) return 'email'
  return 'connection'
}

export function inferFit(task: string, blob: string): PipelineFit {
  const want = task.toLowerCase().split(/\W+/).filter((w) => w.length > 3)
  const hay = blob.toLowerCase()
  let n = 0
  for (const w of want) if (hay.includes(w)) n += 1
  const companyish = /inc|llc|gmbh|startup|saas|platform|company|series|b2b|pricing|hiring|engineer|vp |director/.test(hay)
  if (n >= 3 && companyish) return 'fit'
  if (n >= 1) return 'maybe'
  return companyish ? 'maybe' : 'no'
}

export function companyFromTitle(title: string) {
  return title.split(/\s[|\-–:—]\s/)[0].replace(/\s+(pricing|home|official|careers?|linkedin).*/i, '').trim().slice(0, 48)
}

function esc(s: string) {
  return s.replace(/\|/g, '/').slice(0, 48)
}

export type { PipelineChannel, PipelineFit, PipelineKind, PipelineRecord, PipelineStatus }

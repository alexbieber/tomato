import { uid } from './cn'
import { memoryFor } from './feedback'
import { store } from './storage'
import type { MemoryItem } from './types'

export type MetaKind =
  | { kind: 'none' }
  | { kind: 'save-skill' }
  | { kind: 'routine'; cadence: string }
  | { kind: 'show-memory' }
  | { kind: 'create-companion'; role: string }
  | { kind: 'force-plan' }
  | { kind: 'fill-form' }
  | { kind: 'remember-all' }
  | { kind: 'watch' }

let lastWorkPrompt = ''

export function noteWork(text: string) {
  if (parseMeta(text).kind === 'none') lastWorkPrompt = text.trim()
}

export function handleMetaText(task: string, companionId: string) {
  const meta = parseMeta(task)
  if (meta.kind === 'save-skill') return applySaveSkill(companionId)
  if (meta.kind === 'routine') return applyRoutine(meta.cadence, companionId)
  if (meta.kind === 'show-memory') return showMemory(companionId)
  if (meta.kind === 'create-companion') return applyCreateCompanion(meta.role)
  if (meta.kind === 'remember-all') return applyRememberAll(task, companionId)
  return null
}

export function parseMeta(raw: string): MetaKind {
  const t = raw.trim()
  const lower = t.toLowerCase()

  if (/plan (this |it )?out first|what(?:'s| is) the right approach|flip on plan/i.test(t)) {
    return { kind: 'force-plan' }
  }
  if (/watch this (page|tab|site)|monitor this page/i.test(lower) && t.split(/\s+/).length <= 8) {
    return { kind: 'watch' }
  }
  if (/that worked|save (it|this|that) as a skill|save (this|it) so we can run/i.test(lower)) {
    return { kind: 'save-skill' }
  }
  if (/set (this|it) up to run|every weekday|every monday|as a routine|on a schedule/i.test(lower)) {
    const cadence = /weekday/.test(lower)
      ? 'Weekdays 8:00'
      : /monday/.test(lower)
        ? 'Monday 8:00'
        : /hourly/.test(lower)
          ? 'Hourly'
          : 'Weekdays 8:00'
    return { kind: 'routine', cadence }
  }
  if (/show me what you remember|what do you (know|remember) about me|your memory/i.test(lower)) {
    return { kind: 'show-memory' }
  }
  if (/create (a )?(separate )?agent|new companion|another agent/i.test(lower)) {
    const role =
      /sales|pipeline|outreach|crm/i.test(t)
        ? 'Sales'
        : /recruit|talent|hiring/i.test(t)
          ? 'Talent'
          : /extract|sheet|data/i.test(t)
            ? 'Extract'
            : /competit|market/i.test(t)
              ? 'Research'
              : /ops|inbox|calendar|finance/i.test(t)
                ? 'Ops'
                : 'Custom'
    return { kind: 'create-companion', role }
  }
  if (/fill (out |in )?(this |the )?form|use my information|with my (info|details)/i.test(lower)) {
    return { kind: 'fill-form' }
  }
  if (/here(?:'s| is) (my company|what i(?:'m| am) working|who i am)|read up on it and remember/i.test(lower)) {
    return { kind: 'remember-all' }
  }
  return { kind: 'none' }
}

export function applySaveSkill(companionId: string) {
  const prompt = lastWorkPrompt.trim()
  if (!prompt) return 'Nothing to save yet. Run a task, then say “save it as a skill.”'
  const skill = {
    id: uid('skill'),
    name: prompt.slice(0, 48),
    description: 'Learned from a run',
    prompt,
    companionId,
    learned: true,
  }
  store.saveSkills([skill, ...store.skills()])
  return `Saved skill **${skill.name}** on this companion. Click it in the sidebar to rerun, or type \`/${skill.id.replace(/^skill-/, '')}\`.`
}

export function applyRoutine(cadence: string, companionId: string) {
  const prompt = lastWorkPrompt.trim() || 'Prep my day from this tab. Bullets with links.'
  const days = cadence.match(/in\s+(\d+)\s+days?/i)
  const item = {
    id: uid('rt'),
    name: prompt.slice(0, 40),
    cadence,
    skillId: '',
    prompt,
    enabled: true,
    companionId,
    lastRunAt: days ? undefined : Date.now(),
    runAt: days ? Date.now() + Number(days[1]) * 24 * 60 * 60 * 1000 : undefined,
  }
  store.saveRoutines([item, ...store.routines()])
  return `Routine **${item.name}** · ${cadence}. It runs in this window when due. Pause it from Routines.`
}

export function applyWatch(url: string, title: string) {
  if (!url || url.startsWith('tomato://')) {
    return 'Open a page first, then ask me to watch it.'
  }
  const item = {
    id: uid('watch'),
    url,
    title,
    fingerprint: '',
    lastChecked: 0,
    changed: false,
    enabled: true,
  }
  store.saveWatches([item, ...store.watches().filter((w) => w.url !== url)])
  return [
    `Watching **${title}** (${url.replace(/^https?:\/\//, '')}).`,
    '',
    'I’ll fingerprint the public text every few minutes while this window is open and tell you if it changes. Close Tomato and the watch pauses.',
  ].join('\n')
}

export function showMemory(companionId: string) {
  const items = memoryFor(companionId)
  if (!items.length) {
    return [
      '# Memory',
      'Empty. Tell me your name, company, and how you like work written — or say “next time prefer bullets.”',
      '',
      'Files I keep (editable in Memory):',
      '- preferences.md',
      '- people.md',
      '- projects.md',
      '- company.md',
      '- style.md',
    ].join('\n')
  }
  const grouped = new Map<string, MemoryItem[]>()
  for (const m of items) {
    const path = m.path || `${(m.title || 'note').toLowerCase().replace(/\s+/g, '-')}.md`
    grouped.set(path, [...(grouped.get(path) || []), m])
  }
  const blocks = [...grouped.entries()].map(([path, rows]) => {
    return [`## ${path}`, ...rows.map((r) => `- **${r.title}:** ${r.body}`)].join('\n')
  })
  return ['# Memory', 'Editable notes on this device — not a black box.', '', ...blocks].join('\n')
}

export function applyCreateCompanion(role: string) {
  const map: Record<string, { id: string; name: string; brief: string }> = {
    Sales: {
      id: 'vine',
      name: 'Vine',
      brief: 'Sales companion. Hunt ICP, pricing, CTA, draft outreach. Never send without approval.',
    },
    Talent: {
      id: 'harvest',
      name: 'Harvest',
      brief: 'Talent companion. Source, one-pagers, interview briefs. Will not message until you approve.',
    },
    Extract: {
      id: 'pulp',
      name: 'Pulp',
      brief: 'Extract companion. Tables, lists, pagination, clean sheets. You approve app writes.',
    },
    Research: {
      id: 'shade',
      name: 'Shade',
      brief: 'Competition companion. Pricing, reviews, launches, weekly competitor moves.',
    },
    Ops: {
      id: 'canopy',
      name: 'Canopy',
      brief: 'Ops companion. Morning briefs, inbox-style bullets, follow-ups. Nothing sends.',
    },
  }
  const preset = map[role]
  if (preset) {
    return `**${preset.name}** already owns ${role.toLowerCase()}. Open Companions (people icon) and switch — separate thread, memory, and skills.`
  }
  const custom = {
    id: uid('co'),
    name: `${role} desk`,
    role,
    brief: `Custom companion for ${role}. Describe the job in Memory.`,
  }
  store.saveCompanions([...store.companions(), custom])
  return `Created **${custom.name}**. Open Companions and switch to it. Give them a brief in Memory so they learn how you work.`
}

export function applyRememberAll(text: string, companionId: string) {
  const item: MemoryItem = {
    id: uid('mem'),
    title: /company/i.test(text) ? 'Company' : /working/i.test(text) ? 'This week' : 'About you',
    body: text.replace(/^(here(?:'s| is)[^.]*[.:]\s*)/i, '').trim() || text,
    updatedAt: Date.now(),
    companionId,
    path: /company/i.test(text) ? 'company.md' : /working/i.test(text) ? 'projects.md' : 'preferences.md',
  }
  store.saveMemory([item, ...store.memory()])
  return `Saved to **${item.path}**. I’ll use it on this companion. Edit or delete it in Memory anytime.`
}

export function valueFromMemory(field: string, companionId: string) {
  const blob = memoryFor(companionId)
    .map((m) => `${m.title} ${m.body}`)
    .join('\n')
  const email = blob.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)
  if (/e-?mail|mail/i.test(field) && email) return email[0]
  const phone = blob.match(/\+?\d[\d\s().-]{8,}\d/)
  if (/phone|tel|mobile/i.test(field) && phone) return phone[0]
  const company = blob.match(/(?:company|org(?:anization)?)\s*[:\-]\s*(.+)/i)
  if (/company|organization|employer/i.test(field) && company) return company[1].split(/[.\n]/)[0].trim()
  const name = blob.match(/(?:my name is|i(?:'m| am)|name\s*[:\-]\s*)([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/)
  if (/name|full name|first/i.test(field) && name) return name[1]
  return null
}

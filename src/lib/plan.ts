import { classifyIntent } from './intent'
import { detectLoop } from './jobs'
import { outreachCap, wantsLoggedInWork } from './liveSession'
import type { Playbook } from './playbook'

export function needsPlan(task: string, planMode: boolean) {
  if (planMode) return true
  const t = task.toLowerCase()
  if (/plan (this |it )?out first|what(?:'s| is) the right approach/.test(t)) return true
  if (/\b(send|purchase|checkout|delete|book|submit|sign up)\b/.test(t)) return true
  if (wantsLoggedInWork(task)) return true
  if (/\b(\d{2,}|20|15|10)\b/.test(t) && /(lead|compan|candidate|tab|source|engineer)/.test(t)) return true
  const intent = classifyIntent(task)
  return intent.kind === 'research' || intent.kind === 'hunt'
}

export function describePlan(task: string, book: Playbook) {
  const loop = detectLoop(task, book)
  if (wantsLoggedInWork(task)) {
    const cap = outreachCap(task)
    return [
      `# Plan · ${book.name}`,
      task,
      '',
      '## Approach',
      '1. Use the live desktop tab you already logged into — I never ask for a password',
      '2. If this is a login wall, I stop so you can sign in in this window',
      '3. Read the open profile / thread',
      '4. Draft a note from what is actually on the page',
      '5. Type it after you Approve. Send / Connect / InMail needs a second Approve',
      `6. Cap this run at ${cap} profile(s), human pace — then I stop. Not 100 unattended sends`,
      '7. Log the local pipeline and queue follow-ups for day 5 and day 14',
      '',
      'Approve to run. Skip to stop.',
    ].join('\n')
  }
  if (loop === 'sales' || loop === 'talent') {
    return [
      `# Plan · ${book.name}`,
      task,
      '',
      '## Approach',
      '1. Read ICP from memory if you saved one',
      '2. Spawn public-web readers (unique hosts)',
      '3. Qualify each row fit / maybe / no and pick connection vs DM vs email vs skip',
      '4. Draft at most 5 notes — nothing sends',
      '5. Log the local pipeline (not HubSpot/Ashby OAuth)',
      '6. Queue follow-ups for day 5 and day 14',
      '',
      'Approve to run. Skip to stop.',
    ].join('\n')
  }
  if (loop === 'compete') {
    return [
      `# Plan · ${book.name}`,
      task,
      '',
      '## Approach',
      '1. Name each competitor (from the ask, this page, or a hunt)',
      '2. One public reader per company: product, price, positioning, reviews',
      '3. Side-by-side sheet with dated sources',
      '',
      'Approve to run. Skip to stop.',
    ].join('\n')
  }
  const intent = classifyIntent(task)
  const steps: string[] = []
  if (intent.kind === 'open') steps.push(`Open ${intent.url}`)
  if (intent.kind === 'hunt' || intent.kind === 'research' || intent.kind === 'search') {
    const n = intent.kind === 'search' ? 5 : intent.count
    steps.push(`Spawn ${n} readers in parallel on the public web`)
    steps.push('Each reader returns a one-liner from a unique host')
    steps.push('Merge into a table you can save as a sheet')
  } else {
    steps.push('Read the live tab’s structure')
    steps.push(`Walk it as ${book.name} (${book.role})`)
    if (intent.kind === 'click') steps.push(`Click “${intent.name}”`)
    if (intent.kind === 'type') steps.push(`Type into ${intent.name}`)
    steps.push('Draft the output — nothing sends')
  }
  steps.push('Ask before send, signup, checkout, or an app write')
  return [
    `# Plan · ${book.name}`,
    task,
    '',
    '## Approach',
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    '',
    '## Before I run',
    '1. How many sources — 5, 10, or 20?',
    '2. Public web only, or is there a logged-in tab I should use?',
    '3. Output: sheet, brief, or both?',
    '',
    'Approve to run with defaults. Skip to stop. Reply with changes.',
  ].join('\n')
}

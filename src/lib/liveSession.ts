export function isDesktop() {
  return typeof window !== 'undefined' && Boolean(window.tomato?.isDesktop)
}

export function wantsLoggedInWork(task: string) {
  return /\b(linkedin|inmail|connection request|\bdm\b|sales navigator|message (them|him|her|this|these)|outreach to \d+)\b/i.test(
    task,
  )
}

export function loginWall(text: string, url = '') {
  const t = `${url} ${text}`.toLowerCase()
  return (
    /sign in|log in|join now|welcome back|enter your password|two-step|checkpoint|authwall/i.test(t) &&
    /linkedin|google\.com\/account|facebook|x\.com\/i\/flow|login/i.test(t)
  )
}

export function outreachCap(task: string) {
  const n = Number(task.match(/\b(\d{1,3})\b/)?.[1])
  if (!Number.isFinite(n) || n <= 0) return 1
  return Math.min(n, 5)
}

export function desktopNeededMarkdown() {
  return [
    '# Live session — use Tomato desktop',
    '',
    'Strawberry’s loop is a real browser window you already logged into. The web tab cannot hold a LinkedIn (or Gmail) session.',
    '',
    '1. In this project run `npm run desktop`.',
    '2. Log into LinkedIn / Gmail / HubSpot **yourself** in the Tomato window.',
    '3. Open the profile or thread.',
    '4. Ask Vine to draft. Approve before Connect, Send, or InMail.',
    '',
    'I never ask for your password. I will not send 100 messages unattended — one profile, then Approve, cap 5 per run.',
  ].join('\n')
}

export function sessionHelpMarkdown() {
  return [
    '# How this tab works',
    '',
    'You log in. I use this session. I do not store your password.',
    '',
    '- **Draft** on the open profile or page.',
    '- **Type** into the composer after you Approve.',
    '- **Send / Connect / InMail** only after a second Approve.',
    '- **Pace:** one profile at a time, human delays, max 5 in a run. Then I stop.',
    '- If you see a login wall, sign in in this window — do not paste credentials in chat.',
  ].join('\n')
}

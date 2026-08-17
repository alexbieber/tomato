import { uid } from './cn'
import type { Companion, Connection, Settings, Skill } from './types'

export const NEW_TAB = 'tomato://new'

export const defaultSettings = (): Settings => ({
  provider: 'openai',
  apiKey: '',
  model: 'gpt-4o-mini',
  baseUrl: '',
  agentMode: true,
  planMode: false,
  excludedHosts: ['chase.com', 'bankofamerica.com', 'wellsfargo.com'],
})

export const DEFAULT_COMPANIONS: Companion[] = [
  {
    id: 'ripe',
    name: 'Ripe',
    role: 'General',
    brief: 'Default companion. Reads page structure, clicks and types on the live tab, asks before irreversible actions.',
  },
  {
    id: 'vine',
    name: 'Vine',
    role: 'Sales',
    brief: 'Sales companion. Walks a site for ICP, pricing, and CTA, then drafts outreach. Never send without approval.',
  },
  {
    id: 'harvest',
    name: 'Harvest',
    role: 'Talent',
    brief: 'Talent companion. Reads profiles and career pages into one-pagers and interview briefs. Will not message anyone until you approve.',
  },
  {
    id: 'canopy',
    name: 'Canopy',
    role: 'Ops',
    brief: 'Ops companion — inbox, calendar, morning briefs, follow-ups. Bullets over essays. Nothing sends without you.',
  },
  {
    id: 'pulp',
    name: 'Pulp',
    role: 'Extract',
    brief: 'Extract companion. Pull lists, pricing, and tables — including pagination — into a clean sheet. You approve app writes.',
  },
  {
    id: 'shade',
    name: 'Shade',
    role: 'Research',
    brief: 'Competition companion. Track pricing, reviews, launches, and positioning. Weekly moves, with sources.',
  },
]

export const DEFAULT_CONNECTIONS: Connection[] = [
  { id: 'linkedin', name: 'LinkedIn', mode: 'session', blurb: 'Use the desktop tab you logged into. Never paste a password.', connected: false },
  { id: 'gmail', name: 'Gmail', mode: 'session', blurb: 'Read the live inbox tab. Drafts stay local until you Approve send.', connected: false },
  { id: 'calendar', name: 'Calendar', mode: 'session', blurb: 'Meeting prep from the open invite tab plus memory.', connected: false },
  { id: 'slack', name: 'Slack', mode: 'session', blurb: 'Draft from the open channel. Nothing posts without you.', connected: false },
  { id: 'hubspot', name: 'HubSpot', mode: 'local', blurb: 'Local CRM log in HubSpot shape. Does not write to HubSpot.', connected: false },
  { id: 'salesforce', name: 'Salesforce', mode: 'local', blurb: 'Local CRM log. Nothing writes live.', connected: false },
  { id: 'attio', name: 'Attio', mode: 'local', blurb: 'Local CRM log in Attio shape.', connected: false },
  { id: 'ashby', name: 'Ashby', mode: 'local', blurb: 'Local ATS log in Ashby shape. Does not write to Ashby.', connected: false },
  { id: 'notion', name: 'Notion', mode: 'local', blurb: 'Save briefs as local artifacts labeled Notion.', connected: false },
  { id: 'sheets', name: 'Sheets', mode: 'local', blurb: 'Save tables as local sheet artifacts.', connected: false },
  { id: 'github', name: 'GitHub', mode: 'session', blurb: 'Use the open repo tab. No token in chat.', connected: false },
  { id: 'linear', name: 'Linear', mode: 'local', blurb: 'Turn decisions into a local issue draft.', connected: false },
]

export const DEFAULT_SKILLS: Skill[] = [
  {
    id: 'summarize',
    name: 'Summarize page',
    description: 'A tight brief of what this page is saying, and why it matters.',
    prompt:
      'Summarize the current page for a busy operator. Include: what this is, 5 key takeaways, any numbers/pricing, and a recommended next action.',
  },
  {
    id: 'pricing',
    name: 'Extract pricing',
    description: 'Pull every plan, price, and limit into a clean table.',
    prompt:
      'Extract every pricing plan on this page into a markdown table with columns: Plan, Price, Billing period, Limits, Notable features. Flag anything unclear. Then add a one-line recommendation for a 10-person startup.',
  },
  {
    id: 'brief',
    name: 'Competitive brief',
    description: 'Turn this company page into a one-pager.',
    prompt:
      'Write a competitive brief from this page: company, product, ICP, pricing signals, positioning, strengths, gaps, and 3 questions we should still answer. Keep it to one page. Save it as a brief artifact.',
  },
  {
    id: 'outreach',
    name: 'Draft outreach',
    description: 'A short, specific note based on what is on screen.',
    prompt:
      'Draft a 90-word outbound email based on this page. Specific, not salesy. Include a subject line and a PS with one sharp observation from the page. Do not send.',
  },
  {
    id: 'leads',
    name: 'Lead list',
    description: 'Find people, companies, or roles mentioned here.',
    prompt:
      'From this page, extract a lead list as a markdown table: Name/Company, Role or type, Why they matter, Source snippet, Suggested next step. Only include what is actually on the page.',
  },
  {
    id: 'sheet',
    name: 'To spreadsheet',
    description: 'Turn lists and tables on this page into CSV.',
    prompt:
      'Convert the structured data on this page into CSV. Infer sensible headers. Put the CSV in a fenced code block, then save it as a sheet artifact.',
  },
  {
    id: 'translate',
    name: 'Translate',
    description: 'Turn this page into plain English (or another language if asked).',
    prompt: 'Translate the current page into clear English. Keep names, prices, and links. Then give a 5-line summary.',
  },
  {
    id: 'explain',
    name: 'Explain',
    description: 'Break down dense or technical content.',
    prompt: 'Explain this page like I am smart but new to the topic. Define jargon. Call out what actually matters.',
  },
  {
    id: 'compare',
    name: 'Compare tabs',
    description: 'Side-by-side of every open page.',
    prompt:
      'Read every open tab. Compare them in a table: page, what it is, pricing or key numbers, strengths, gaps. End with a recommendation. Cite the tabs you used.',
  },
  {
    id: 'meeting',
    name: 'Meeting brief',
    description: 'Prep from this page plus memory.',
    prompt:
      'Prepare a meeting brief from this page and any memory. Include: who, why now, what they care about, 3 questions, likely objections, a next-step CTA. Save as a brief artifact.',
  },
  {
    id: 'deck',
    name: 'Make a deck',
    description: 'Turn this page into slides.',
    prompt:
      'Turn this page into a 6-slide outline: title, problem, product, proof, pricing or plan, ask. Write speaker notes. Save as a deck artifact.',
  },
  {
    id: 'extract',
    name: 'Extract data',
    description: 'Pull structured data from this page into a table.',
    prompt:
      'Extract every structured list or table on this page into a markdown table with inferred headers. Follow pagination or “load more” if Agent mode is on. Save as a sheet artifact. Flag anything unclear.',
  },
  {
    id: 'listen',
    name: 'Social listening',
    description: 'What people are saying, with links.',
    prompt:
      'Search the public web for recent discussion of this company or product (reviews, Reddit, news). Return themes, sentiment, and source URLs. Do not invent quotes.',
  },
  {
    id: 'investor',
    name: 'Investor update',
    description: 'Draft a founder update from this tab.',
    prompt:
      'Draft this week’s investor update from this page and memory: wins, misses, metrics, asks. Short. Save as a brief. Do not send.',
  },
  {
    id: 'qualify',
    name: 'Qualify lead',
    description: 'ICP fit from this page.',
    prompt:
      'Qualify this account against our ICP in memory. Fit / maybe / no, with evidence from the page. Suggested next step. Do not send outreach.',
  },
  {
    id: 'pipeline',
    name: 'Prospecting loop',
    description: 'Hunt, qualify, draft (cap 5), log pipeline, queue day 5 / day 14 follow-ups.',
    prompt:
      'Find leads for this ICP. Qualify fit/maybe/no, pick connection vs DM vs email, draft at most 5 notes, log the local pipeline, and queue follow-ups for day 5 and day 14. Do not send.',
  },
  {
    id: 'followup',
    name: 'Chase follow-ups',
    description: 'Due pipeline bumps. Nothing sends.',
    prompt: 'Chase follow-ups from the pipeline. Draft bumps. Do not send.',
  },
  {
    id: 'morning',
    name: 'Morning brief',
    description: 'Urgent follow-ups, open tabs, memory. You still send.',
    prompt: 'Morning brief from this tab, pipeline, and memory. Urgent first, with links.',
  },
  {
    id: 'onepager',
    name: 'Candidate one-pager',
    description: 'Profile to a hiring one-pager.',
    prompt:
      'Write a candidate one-pager from this page: role, strengths, risks, outreach angle, 3 interview questions. Do not message anyone.',
  },
]

export function newTab(): import('./types').Tab {
  return { id: uid('tab'), url: NEW_TAB, title: 'New tab', loading: false, stack: [NEW_TAB], stackIndex: 0 }
}

export const SAMPLE_PAGE = {
  url: 'https://pulp.dev/pricing',
  title: 'Pulp — Pricing',
  text: `Pulp is an analytics workspace for growth teams.

Plans
Seed — $0/month. 2 seats. 5k events. Community support. Bring your own warehouse.
Grove — $49/month per seat billed yearly. 100k events. Shared dashboards. Slack alerts. CSV export.
Orchard — $129/month per seat. 2M events. Reverse ETL. SSO. Dedicated success.
Canopy — Custom. Unlimited events. VPC. Audit logs. Warehouse sync. MSA.

All paid plans include a 14-day trial. No credit meter for queries. Overages billed at $8 per additional 100k events.

Competitors mentioned: Mixpanel, Amplitude, PostHog.
Customers: Northline, Fold, Kitebound.
`,
}

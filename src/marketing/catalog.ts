export type UseCase = {
  slug: string
  label: string
  prompt: string
  hook: string
  problem: string
  tries: { t: string; d: string }[]
}

export const USE_CASES: UseCase[] = [
  {
    slug: 'research',
    label: 'Market research',
    prompt: 'Build a competitive brief on our top 3 competitors',
    hook: 'The thinking is the valuable part. The gathering should not take longer than the thinking.',
    problem:
      'Research is mostly clicking: tabs, snippets, cross-references, then trying to remember where you saw that one number.',
    tries: [
      { t: 'Competitive analysis', d: 'One agent per competitor: product, pricing, positioning, traction, reviews. Side-by-side with sources dated.' },
      { t: 'Company deep dive', d: 'Website, news, reviews, hiring, contacts — the afternoon of tabs, in minutes.' },
      { t: 'Track competitor moves', d: 'Hiring, ads, exec posts, launches. Save it as a weekly routine.' },
      { t: 'Academic and technical', d: 'Scholar, arXiv, GitHub. Summaries with methodology notes, not vibes.' },
    ],
  },
  {
    slug: 'sales-prospecting',
    label: 'Sales prospecting',
    prompt: 'Find 20 VP of Sales leads at Series B startups',
    hook: 'Strategy and selling get whatever is left after CRM admin. Tomato takes the admin.',
    problem: 'Sourcing, enrichment, outreach drafts, and call prep live in a dozen tabs. None of that is selling.',
    tries: [
      { t: 'Source leads', d: 'Clarify ICP, search, qualify, explain who was filtered and why.' },
      { t: 'Update the CRM', d: 'Match pages to HubSpot or Salesforce records. Flag job changes and duplicates. You approve writes.' },
      { t: 'Reach out', d: 'Drafts in your tone, quoting something specific. Nothing sends without you.' },
      { t: 'Prep meetings', d: 'Calendar → company news → CRM history → a one-page brief with three questions.' },
    ],
  },
  {
    slug: 'recruiting',
    label: 'Candidate sourcing',
    prompt: 'Source 10 senior frontend engineers open to new roles',
    hook: 'Your time is the conversation. Most of the week is getting that conversation set up.',
    problem: 'LinkedIn tabs, spreadsheets, personalized notes, ATS logging. Thirteen hours a week, before anyone talks.',
    tries: [
      { t: 'Source candidates', d: 'Role in, shortlist out: LinkedIn, GitHub, sites. Fit notes and outreach angles.' },
      { t: 'Update the ATS', d: 'Ashby-style hygiene: duplicates, prior contact, status. You confirm writes.' },
      { t: 'Reach out', d: 'Notes that cite a repo, a talk, or a post. Review before anything leaves.' },
      { t: 'Prep interviews', d: 'Calendar plus portfolio plus prior notes into a structured question set.' },
    ],
  },
  {
    slug: 'data-extraction',
    label: 'Web data extraction',
    prompt: 'Pull pricing for every plan on this page into a sheet',
    hook: 'Analyze the data. Stop collecting it by hand.',
    problem: 'Scrapers break when the layout twitches. Copy-paste ends at 5pm with a dirty sheet.',
    tries: [
      { t: 'Extract a list', d: 'Point Ripe at a page. Pagination, load-more, detail clicks. Clean columns.' },
      { t: 'Enrich in parallel', d: 'One sub-agent per row: funding, site, stack, a contact path.' },
      { t: 'Monitor competitors', d: 'Catalog, pricing, reviews. Save the skill. Rerun Mondays.' },
      { t: 'Export anywhere', d: 'Sheets, Notion, CSV, or a table in chat. Remembers your destination.' },
    ],
  },
  {
    slug: 'marketing',
    label: 'Social listening',
    prompt: 'Summarize what customers are saying about our product this month',
    hook: 'Great marketing is informed. Getting informed should not take all day.',
    problem: 'Audience, competitors, and timing live across feeds, ads libraries, and dashboards.',
    tries: [
      { t: 'Analyze competitors', d: 'Feeds, ads, founder posts. What is working, with receipts.' },
      { t: 'Social listening', d: 'Reddit, X, reviews, forums. Themes with links, not a mood board.' },
      { t: 'Find creators', d: 'Fit over follower count. Draft outreach from their actual content.' },
      { t: 'Compile metrics', d: 'Ads, analytics, social — one report, same structure every week.' },
    ],
  },
  {
    slug: 'operations',
    label: 'Founder updates',
    prompt: "Draft this week's investor update from our metrics doc",
    hook: 'Ops is the glue. Ops should not be fourteen tabs at 8am.',
    problem: 'Numbers in one dashboard, paste into another, chase follow-ups, prep everyone else’s day.',
    tries: [
      { t: 'Morning brief', d: 'Inbox, calendar, Slack, tasks. Urgent first. Links, not an essay. Schedule it.' },
      { t: 'Compile reports', d: 'Pull from the places you already live. Memorize the format.' },
      { t: 'Chase follow-ups', d: 'Meetings without a sent reply. Context plus a draft. You hit send.' },
      { t: 'Research and plan', d: 'Vendors, travel, events. Parallel tabs, one overview.' },
    ],
  },
  {
    slug: 'meetings',
    label: 'Meeting prep',
    prompt: 'Prep me for the next external meeting from calendar, mail, and the company site',
    hook: 'The hard part is not the recap. It is finding the right context in time.',
    problem: 'A useful brief needs calendar, thread, CRM, site, and a plan — not a Wikipedia page.',
    tries: [
      { t: 'Sales discovery', d: 'Invite, thread, CRM, company. Questions plus a demo path that matches them.' },
      { t: 'Onboarding', d: 'Who joined, what plan, where they stuck, the first win to show.' },
      { t: 'Partnerships', d: 'Audience, pricing, overlap, a low-risk pilot.' },
      { t: 'Voice to action', d: 'Record in Tomato. Transcript stays on the thread. Decisions, owners, drafts.' },
    ],
  },
  {
    slug: 'getting-started',
    label: 'Getting started',
    prompt: 'What can you help me with today?',
    hook: 'You should not have to learn AI. Ripe should learn how you work.',
    problem: 'Most browser work is a loop: open tabs, gather, move it somewhere else, repeat.',
    tries: [
      { t: 'Start with a real task', d: 'Research, a report, a list. Plain language. No command palette to memorize.' },
      { t: 'Let Ripe ask questions', d: 'Clarifying questions are how it learns your bar.' },
      { t: 'Review and refine', d: '“Next time prioritize X.” That becomes memory you can edit.' },
      { t: 'Save what works', d: 'A skill you own. A routine if it should run Monday without you.' },
    ],
  },
]

export const FEATURES = [
  {
    slug: 'presentations',
    label: 'Presentations',
    title: 'Decks from the page, not from a blank file.',
    body: 'Give Ripe the audience, the goal, and the tab. It researches, outlines, and fills a first version you can sharpen. Posters, one-pagers, and comparison layouts live in Artifacts — not another paste into a slide tool.',
    points: ['Draft decks from any source, including pages behind login on desktop', 'Research summaries with evidence and a recommendation', 'Iterate: fewer slides, calmer tone, a different ask'],
  },
  {
    slug: 'meetings',
    label: 'Meeting notes',
    title: 'Voice in. Decisions out. No meeting bot in the call.',
    body: 'Tomato listens on this device, attaches the transcript to the companion thread, and turns it into recaps, tasks, and drafts. Useful for calls, walkthroughs, and the thought you do not want to lose while switching tabs.',
    points: ['Record without inviting a bot', 'Pull decisions, owners, and open questions', 'Keep the transcript on the thread so follow-ups have context'],
  },
  {
    slug: 'routines',
    label: 'Routines',
    title: 'The work that keeps coming back, on a trigger.',
    body: 'A routine is a skill plus a cadence: new mail, a calendar event, a Slack mention, or Monday 8am. Ripe runs the loop and pauses where judgment belongs — before send, before a record changes.',
    points: ['Trigger from schedule or a connected app', 'Move across tabs and tools with context intact', 'Approval gates on anything irreversible'],
  },
  {
    slug: 'connections',
    label: 'Connections',
    title: 'Gmail, Calendar, Slack, Notion, CRM, GitHub — plus MCP.',
    body: 'Native connectors for the apps operators already live in. Register any MCP server on top. Ripe uses whichever fits the step: an API when it is cleaner, the live tab when the data only exists on the page.',
    points: ['Connect without a JSON file', 'Revoke from Settings', 'MCP for internal tools the catalog does not cover'],
  },
]

export const POSTS = [
  {
    slug: 'getting-started',
    title: 'Get started with Tomato: companions, skills, and routines',
    dek: 'Ripe is the companion. Skills are workflows you own. Routines run them when you are not looking.',
  },
  {
    slug: 'coming-from-chatgpt',
    title: 'Coming from ChatGPT or Claude?',
    dek: 'A chatbot answers. Tomato acts on the tabs and apps in front of you — after you approve.',
  },
  {
    slug: 'for-teams',
    title: 'Tomato for teams: shared companions, skills, and billing',
    dek: 'When one person figures out a workflow, everyone runs it. Conversations stay private.',
  },
  {
    slug: 'for-sales',
    title: 'Tomato for sales: research, outreach, and CRM hygiene',
    dek: 'Source, enrich, draft, prep. You still send. The CRM stays a place you can trust.',
  },
  {
    slug: 'for-meetings',
    title: 'Tomato for meetings: prep, transcripts, follow-ups',
    dek: 'Briefs from calendar, mail, CRM, and the open tab. Voice notes without a bot.',
  },
  {
    slug: 'agents-vs-chatbots',
    title: 'Browser agents vs chatbots',
    dek: 'If the output is an answer, use a chat box. If it is a spreadsheet, a CRM row, or a brief from five tabs, use Tomato.',
  },
]

export const FAQS = [
  {
    q: 'What platforms is Tomato available on?',
    a: 'Launch it in any modern browser now. The desktop app (macOS 11+ and Windows 10+) adds a real Chromium webview for sites that block iframes.',
  },
  {
    q: 'Can Tomato transcribe meetings?',
    a: 'Yes. Record in the Meetings panel. Speech stays on this device, attaches to the Ripe thread, and can be turned into recaps, tasks, and drafts. No bot joins the call.',
  },
  {
    q: 'How is Tomato different from ChatGPT, Copilot, or Claude?',
    a: 'Those products answer in a box. Tomato reads the live tab, can navigate, extract, compare open pages, and save skills you rerun. Chatbots still win at pure writing from a pasted brief.',
  },
  {
    q: 'What can I delegate to Tomato?',
    a: 'Research, prospecting, sourcing, extraction, meeting prep, founder updates, social listening, decks, and any loop you can describe once and save as a skill. Ripe asks before send, purchase, or delete.',
  },
  {
    q: 'What search engine does Tomato use?',
    a: 'DuckDuckGo. Paste any URL in the address bar. Ripe can search and then open the sources.',
  },
  {
    q: 'How is my data handled?',
    a: 'Tabs, memory, skills, keys, transcripts, and passwords stay in local storage on this device. We do not train on your browsing. Provider keys talk only to the provider you chose.',
  },
  {
    q: 'How do credits work?',
    a: 'They do not. Browsing is free. Ripe Lite runs locally with no key. A full companion uses your OpenAI, Anthropic, or OpenRouter key — metered by them, not by us.',
  },
  {
    q: 'How much does Tomato cost?',
    a: 'Seed is $0. Ripe is $12/mo. Vine (team) is $36/mo. Grove is custom. See Pricing.',
  },
]

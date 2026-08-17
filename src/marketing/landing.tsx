import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bookmark,
  Calendar,
  CreditCard,
  FileText,
  KeyRound,
  Lightbulb,
  Lock,
  Mail,
  MessageSquare,
  Puzzle,
  Shield,
  Sparkles,
} from 'lucide-react'
import { MarketingFooter, MarketingNav } from './chrome'
import { TomatoMark } from '../components/Logo'
import { CompanionCrew, CompanionPortrait } from '../characters/CompanionView'
import { SAMPLE_PAGE } from '../lib/defaults'
import { extractiveHelp } from '../lib/page'
import { cn } from '../lib/cn'
import type { VisualKind } from '../lib/types'
import { FAQS, USE_CASES } from './catalog'

const prompts = [
  'Pull pricing for every plan on this page into a sheet',
  'Write a competitive brief on Pulp vs PostHog',
  'Draft outreach to their VP of Growth',
  'What would break if we switched to Grove?',
]

export function Companion({
  who,
  className,
  alt,
  pose = 'idle',
}: {
  who: string
  className?: string
  alt?: string
  pose?: VisualKind
}) {
  return <CompanionPortrait who={who} className={className} pose={pose} alt={alt ?? who} />
}

export function Landing() {
  return (
    <div className="bg-cream text-ink">
      <MarketingNav />
      <Hero />
      <Logos />
      <MeetCompanion />
      <TabsWork />
      <Stack />
      <UseCaseStrip />
      <GetStarted />
      <Loved />
      <Safety />
      <Faq />
      <Cta />
      <MarketingFooter />
    </div>
  )
}

function Hero() {
  return (
    <section className="grid-fade overflow-hidden px-5 pb-4 pt-16 md:pt-20">
      <div className="mx-auto max-w-4xl text-center">
        <p className="mb-5 text-[13px] font-medium tracking-wide text-tomato-dark">AI that works alongside you</p>
        <h1 className="font-display text-[44px] leading-[1.05] tracking-tight md:text-[72px]">
          A browser with companions
          <br />
          <em className="text-tomato-dark">who actually finish the job.</em>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-ink-soft">
          Tomato is a browser with built-in AI agents that understand your context, tools, and team. No copy-paste. No
          credit packs.
        </p>
        <div className="mt-8 flex justify-center">
          <Link
            to="/app"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-cream hover:bg-night"
          >
            Launch Tomato <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <div className="relative mx-auto mt-10 max-w-5xl">
        <CompanionCrew
          ids={['vine', 'harvest', 'pulp', 'ripe']}
          className="pointer-events-none absolute -top-28 left-0 right-0 z-10 hidden h-44 md:block"
        />
        <HeroDemo />
      </div>
    </section>
  )
}

function HeroDemo() {
  const [input, setInput] = useState(prompts[0])
  const [running, setRunning] = useState(false)
  const [steps, setSteps] = useState<string[]>([])
  const [answer, setAnswer] = useState('')

  async function run(task = input) {
    setRunning(true)
    setAnswer('')
    setSteps(['Reading Pulp pricing…'])
    await wait(400)
    setSteps((s) => [...s, 'Extracting plans and limits…'])
    await wait(450)
    setSteps((s) => [...s, 'Drafting the brief…'])
    await wait(350)
    setAnswer(extractiveHelp(task, SAMPLE_PAGE))
    setRunning(false)
  }

  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-paper shadow-[0_30px_80px_rgb(28_20_18_/0.12)]">
      <div className="flex items-center gap-2 border-b border-line bg-[#f3ece4] px-4 py-3">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <div className="ml-3 flex gap-1 text-[12px]">
          <span className="rounded-t-md bg-paper px-3 py-1">Gmail</span>
          <span className="px-3 py-1 text-ink-soft">#ops</span>
          <span className="px-3 py-1 text-ink-soft">New tab</span>
        </div>
      </div>
      <div className="grid min-h-[440px] md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="relative flex flex-col items-center justify-center gap-4 border-b border-line p-8 md:border-b-0 md:border-r">
          <Companion
            who="ripe"
            className="h-40 w-40"
            pose={running ? (steps.length < 2 ? 'look' : steps.length < 3 ? 'highlight' : 'think') : 'idle'}
          />
          <div className="text-center">
            <div className="text-sm font-semibold">Ripe</div>
            <p className="text-[12px] text-ink-soft">Sees this tab · asks before irreversible actions</p>
          </div>
          <form
            className="flex w-full max-w-md gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void run()
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 rounded-full border border-line bg-cream px-4 py-2.5 text-[13px] outline-none"
              placeholder="Ask Ripe…"
            />
            <button
              type="submit"
              disabled={running}
              className="rounded-full bg-tomato px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60"
            >
              {running ? 'Working' : 'Run'}
            </button>
          </form>
          <p className="flex items-center gap-1.5 text-[12px] text-ink-soft">
            <Lightbulb size={12} /> Create a weekly personal briefing
          </p>
        </div>
        <div className="flex flex-col bg-cream p-5">
          <div className="mb-3 flex items-center gap-2 text-[13px] font-medium">
            <TomatoMark size={16} /> Activity
          </div>
          <div className="min-h-0 flex-1 space-y-2 overflow-auto text-[12px] text-ink-soft">
            {steps.map((s) => (
              <div key={s} className="rounded-lg bg-paper px-3 py-2">
                {s}
              </div>
            ))}
            {answer && (
              <div className="prose-ripe rounded-lg bg-paper px-3 py-3">
                {answer
                  .split('\n')
                  .slice(0, 14)
                  .map((line, i) => (
                    <p key={i} className="mb-1 text-[12px]">
                      {line}
                    </p>
                  ))}
              </div>
            )}
            {!steps.length && (
              <div className="space-y-2 text-[12px]">
                {['Get alerted when new applications come in', 'Write a cold email campaign from your lead list', 'Screen applicants against a job description'].map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setInput(t)
                        void run(t)
                      }}
                      className="flex w-full items-center gap-2 rounded-lg bg-paper px-3 py-2 text-left hover:border-ink/20"
                    >
                      <Sparkles size={12} className="text-tomato" /> {t}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function Logos() {
  const names = ['Northline', 'Fold', 'Kitebound', 'Harbor', 'Silo', 'Orchard Labs']
  return (
    <section className="border-y border-line bg-paper px-5 py-10">
      <p className="text-center text-xs font-medium uppercase tracking-[0.18em] text-ink-soft">
        Trusted by fast-growing teams worldwide
      </p>
      <div className="mx-auto mt-5 flex max-w-4xl flex-wrap items-center justify-center gap-x-10 gap-y-3 text-[15px] font-semibold text-ink/35">
        {names.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </section>
  )
}

function MeetCompanion() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-24 md:grid-cols-2">
      <div>
        <h2 className="font-display text-4xl md:text-5xl">Meet your companions</h2>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          Tomato includes personal AI assistants that follow you around the web. They learn your habits and can use any
          website on your behalf. Six companions — Ripe, Vine, Harvest, Pulp, Canopy, Shade — walk the page and move with
          the work.
        </p>
        <Link to="/app" className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-cream">
          Launch Tomato <ArrowRight size={16} />
        </Link>
      </div>
      <div>
        <div className="h-72 rounded-2xl border border-line bg-paper">
          <CompanionCrew ids={['vine', 'ripe', 'harvest', 'pulp', 'canopy', 'shade']} className="h-full w-full" />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-y-1 text-center text-[11px] text-ink-soft sm:grid-cols-6">
          <span>Vine · sales</span>
          <span>Ripe · general</span>
          <span>Harvest · talent</span>
          <span>Pulp · extract</span>
          <span>Canopy · ops</span>
          <span>Shade · research</span>
        </div>
      </div>
    </section>
  )
}

function TabsWork() {
  const apps = [
    { icon: Mail, label: 'Mail' },
    { icon: MessageSquare, label: 'Chat' },
    { icon: Calendar, label: 'Calendar' },
    { icon: FileText, label: 'Docs' },
  ]
  return (
    <section className="bg-paper px-5 py-24">
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="font-display text-4xl md:text-5xl">Learns from your tabs, works in your tabs</h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-ink-soft">
          Tomato is a shared workspace for you and your companion. It feels instantly familiar, and gives Ripe access to
          everything needed to assist you like no other tool.
        </p>
        <div className="relative mx-auto mt-12 max-w-xl">
          <div className="flex justify-center gap-3">
            {apps.map(({ icon: Icon, label }) => (
              <div key={label} className="flex size-14 items-center justify-center rounded-2xl border border-line bg-cream shadow-sm">
                <Icon size={20} />
              </div>
            ))}
          </div>
          <Companion who="canopy" className="absolute -right-10 -top-8 hidden h-28 w-28 md:block" />
          <div className="mt-6 rounded-full border border-line bg-cream px-5 py-3 text-left text-[13px] text-ink-soft shadow-sm">
            Check Mail, Chat unreads, and Calendar — give me a summary of what actually needs my attention.
          </div>
        </div>
      </div>
    </section>
  )
}

function Stack() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <h2 className="font-display text-4xl md:text-5xl">Your entire AI stack in one place</h2>
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <article className="rounded-3xl border border-line bg-paper p-8">
          <div className="mb-6 grid grid-cols-2 gap-2">
            {['Title', 'Problem', 'Proof', 'Ask'].map((s) => (
              <div key={s} className="rounded-xl bg-cream px-3 py-6 text-center text-[11px] text-ink-soft">
                {s}
              </div>
            ))}
          </div>
          <h3 className="font-display text-2xl">Beautiful presentations</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Branded decks, posters, infographics, and dashboards from any source on the web. Even behind login walls on
            desktop.
          </p>
        </article>
        <article className="rounded-3xl border border-line bg-paper p-8">
          <div className="mb-6 flex items-end justify-center gap-3">
            <Companion who="harvest" className="h-28 w-28" />
            <div className="rounded-xl bg-cream px-3 py-2 text-[11px]">Stop and attach transcript</div>
          </div>
          <h3 className="font-display text-2xl">Automated meeting notes</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Bring Tomato into meetings to take notes, summarize, and automate follow-ups. Without a meeting bot.
          </p>
        </article>
        <article className="rounded-3xl border border-line bg-paper p-8">
          <div className="mb-6 rounded-2xl bg-cream p-4 text-[12px]">
            <div className="font-semibold">Routine: Slack message</div>
            <div className="mt-1 text-ink-soft">Trigger: new mention in #design</div>
            <div className="mt-2">Thought for 1s · Keep the thread moving</div>
          </div>
          <h3 className="font-display text-2xl">Automated workflows</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Recurring tasks on autopilot. If it can be done in a browser, you can automate it.
          </p>
        </article>
        <article className="rounded-3xl border border-line bg-paper p-8">
          <div className="mb-6 flex -space-x-6">
            <Companion who="ripe" className="h-24 w-24" />
            <Companion who="vine" className="h-24 w-24" />
            <Companion who="canopy" className="h-24 w-24" />
          </div>
          <h3 className="font-display text-2xl">Deep personalization</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Tomato memorizes details, habits, people and projects, so you never restart from zero. Memory is a file you
            can edit.
          </p>
        </article>
      </div>
    </section>
  )
}

function UseCaseStrip() {
  return (
    <section className="bg-paper px-5 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-4xl">How Tomato can help you</h2>
            <p className="mt-3 max-w-xl text-ink-soft">Multi-functional by design, so different teams use the same tool.</p>
          </div>
        </div>
        <div className="mt-10 flex gap-4 overflow-x-auto pb-4">
          {USE_CASES.filter((c) => c.slug !== 'getting-started').map((c, i) => {
            const who = (['ripe', 'vine', 'harvest', 'canopy'] as const)[i % 4]
            return (
              <Link
                key={c.slug}
                to={`/use-cases/${c.slug}`}
                className="w-[300px] shrink-0 rounded-3xl border border-line bg-cream p-3 hover:border-ink/20"
              >
                <div className="relative h-40 overflow-hidden rounded-2xl bg-paper">
                  <div className="absolute left-3 right-3 top-3 rounded-xl bg-white px-3 py-2 text-[12px] shadow-sm">
                    “{c.prompt}”
                  </div>
                  <Companion who={who} className="absolute -bottom-6 right-2 h-28 w-28" />
                </div>
                <h3 className="mt-3 px-2 font-semibold">{c.label}</h3>
                <p className="px-2 pb-2 text-[12px] text-ink-soft">{c.hook}</p>
                <span className="px-2 text-[12px] font-semibold text-tomato-dark">See how →</span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function GetStarted() {
  return (
    <section className="grid-fade mx-auto max-w-6xl px-5 py-24">
      <h2 className="text-center font-display text-4xl md:text-5xl">Get started in minutes</h2>
      <p className="mt-3 text-center text-ink-soft">Trying Tomato is easy, fast, and requires no commitment.</p>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <article className="rounded-3xl border border-line bg-paper p-8">
          <h3 className="font-semibold">Launch Tomato</h3>
          <p className="mt-2 text-sm text-ink-soft">Open it in this tab. Desktop is optional.</p>
          <Link to="/app" className="mt-6 inline-flex rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream">
            Launch
          </Link>
        </article>
        <article className="rounded-3xl border border-line bg-paper p-8">
          <h3 className="font-semibold">Import your data</h3>
          <p className="mt-2 text-sm text-ink-soft">Optionally import from another browser.</p>
          <ul className="mt-4 space-y-2 text-sm text-ink-soft">
            <li className="flex items-center gap-2"><Puzzle size={14} /> Chrome bookmarks HTML</li>
            <li className="flex items-center gap-2"><Bookmark size={14} /> Bookmarks</li>
            <li className="flex items-center gap-2"><Lock size={14} /> Passwords stay in your manager</li>
          </ul>
        </article>
        <article className="rounded-3xl border border-line bg-paper p-8">
          <h3 className="font-semibold">Meet your companion</h3>
          <p className="mt-2 text-sm text-ink-soft">Explore personalized use cases together.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Companion who="ripe" className="h-28 w-28" />
            <Companion who="canopy" className="h-28 w-28" />
          </div>
        </article>
      </div>
    </section>
  )
}

function Loved() {
  const quotes = [
    { q: 'I stopped being the API between ChatGPT and Chrome. Ripe just reads the tab.', n: 'Aisha K.', r: 'Head of Ops' },
    { q: 'The skills are files. I can actually edit how the agent qualifies a lead.', n: 'Jonas M.', r: 'BDR lead' },
    { q: 'Meeting notes without inviting a bot. That alone was the switch.', n: 'Priya S.', r: 'Founder' },
    { q: 'Compare tabs is the feature I did not know I needed.', n: 'Leo R.', r: 'Researcher' },
    { q: 'No credit meter. We put a key in Settings and the team just works.', n: 'Mina T.', r: 'RevOps' },
    { q: 'Onboarding felt like a product, not a download page.', n: 'Chris D.', r: 'Recruiter' },
  ]
  return (
    <section className="bg-paper px-5 py-24">
      <div className="mx-auto max-w-6xl">
        <p className="text-center text-sm text-ink-soft">There are 1.5 billion websites. Tomato can use them all.</p>
        <h2 className="mt-3 text-center font-display text-4xl">Loved by ambitious teams</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {quotes.map((t) => (
            <article key={t.n} className="rounded-3xl border border-line bg-cream p-6">
              <p className="text-sm leading-relaxed">“{t.q}”</p>
              <div className="mt-4 flex items-center gap-3">
                <div className="size-9 overflow-hidden rounded-full bg-paper">
                  <Companion who={t.n.startsWith('A') || t.n.startsWith('P') ? 'ripe' : t.n.startsWith('J') ? 'vine' : 'harvest'} className="h-9 w-9" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{t.n}</div>
                  <div className="text-[11px] text-ink-soft">{t.r}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Safety() {
  const items = [
    { icon: Shield, t: 'You’re in the driver’s seat', d: 'Companions ask before taking irreversible actions.' },
    { icon: KeyRound, t: 'Your key, your model', d: 'OpenAI, Anthropic, or OpenRouter. Keys stay on this device.' },
    { icon: CreditCard, t: 'No credit packs', d: 'Browsing is free. AI is metered by your provider, not by us.' },
    { icon: Lock, t: 'We don’t train on your data', d: 'Never on your browsing, chats, or memory files.' },
  ]
  return (
    <section className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-24 md:grid-cols-2">
      <div>
        <h2 className="font-display text-4xl">We’re committed to safety and security for teams and individuals</h2>
        <Link to="/app" className="mt-8 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream">
          Launch Tomato
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map(({ icon: Icon, t, d }) => (
          <article key={t} className="rounded-3xl border border-line bg-paper p-6">
            <Icon size={18} className="text-tomato" />
            <h3 className="mt-4 font-semibold">{t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{d}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="border-t border-line bg-paper px-5 py-24">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h2 className="font-display text-4xl">Frequently asked questions</h2>
          <p className="mt-3 text-ink-soft">Have questions? We’d love to hear from you.</p>
          <Link to="/contact" className="mt-6 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream">
            Contact us
          </Link>
          <Companion who="canopy" className="mt-8 hidden h-48 w-48 md:block" />
        </div>
        <div className="space-y-2">
          {FAQS.map((item, i) => (
            <button
              key={item.q}
              type="button"
              onClick={() => setOpen(i === open ? -1 : i)}
              className="block w-full text-left"
            >
              <div className={cn('rounded-2xl px-4 py-3 text-sm', open === i ? 'bg-ink text-cream' : 'bg-cream')}>
                {item.q}
                {open === i && <p className="mt-2 text-[13px] leading-relaxed text-cream/80">{item.a}</p>}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function Cta() {
  return (
    <section className="grid-fade px-5 py-24 text-center">
      <Companion who="ripe" className="mx-auto h-36 w-36" />
      <h2 className="mt-4 font-display text-4xl md:text-6xl">Experience Tomato for free</h2>
      <p className="mx-auto mt-4 max-w-lg text-ink-soft">No 100MB download required to start. Desktop is there when you want the full webview.</p>
      <Link
        to="/app"
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-cream hover:bg-night"
      >
        Launch the browser <ArrowRight size={16} />
      </Link>
    </section>
  )
}

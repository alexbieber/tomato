import { Link, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { MarketingFooter, MarketingNav } from './chrome'
import { FAQS, FEATURES, POSTS, USE_CASES } from './catalog'

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-cream text-ink">
      <MarketingNav />
      {children}
      <MarketingFooter />
    </div>
  )
}

export function UseCaseHub() {
  return (
    <Shell>
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h1 className="font-display text-5xl">Use cases</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-soft">
          Same browser. Different jobs. Skills make the difference — the pages Strawberry ships as a product, Tomato
          ships as a product.
        </p>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {USE_CASES.map((c) => (
            <Link key={c.slug} to={`/use-cases/${c.slug}`} className="rounded-3xl border border-line bg-paper p-8 hover:border-ink/20">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-tomato-dark">{c.label}</div>
              <p className="mt-3 font-display text-2xl leading-snug">“{c.prompt}”</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm text-ink-soft">
                See how <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  )
}

export function UseCasePage() {
  const { slug } = useParams()
  const c = USE_CASES.find((u) => u.slug === slug)
  if (!c) {
    return (
      <Shell>
        <section className="mx-auto max-w-3xl px-5 py-20">
          <h1 className="font-display text-4xl">Use case not found</h1>
          <Link to="/use-cases" className="mt-4 inline-block text-tomato-dark">
            All use cases
          </Link>
        </section>
      </Shell>
    )
  }
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-16">
        <p className="text-sm font-medium text-tomato-dark">{c.label}</p>
        <h1 className="mt-3 font-display text-5xl leading-tight">{c.hook}</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink-soft">{c.problem}</p>
        <Link
          to="/app"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream"
        >
          Try in Tomato <ArrowRight size={14} />
        </Link>
      </section>
      <section className="bg-paper px-5 py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl">Things to try</h2>
          <div className="mt-8 space-y-4">
            {c.tries.map((t) => (
              <article key={t.t} className="rounded-2xl border border-line bg-cream p-6">
                <h3 className="font-semibold">{t.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t.d}</p>
              </article>
            ))}
          </div>
          <p className="mt-10 rounded-2xl bg-cream p-5 font-display text-xl">“{c.prompt}”</p>
        </div>
      </section>
    </Shell>
  )
}

export function FeaturePage() {
  const { slug } = useParams()
  const f = FEATURES.find((x) => x.slug === slug)
  if (!f) {
    return (
      <Shell>
        <section className="px-5 py-20 text-center">
          <Link to="/">Home</Link>
        </section>
      </Shell>
    )
  }
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <p className="text-sm font-medium text-tomato-dark">{f.label}</p>
        <h1 className="mt-3 font-display text-5xl">{f.title}</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink-soft">{f.body}</p>
        <ul className="mt-8 space-y-3">
          {f.points.map((p) => (
            <li key={p} className="rounded-2xl border border-line bg-paper px-5 py-4 text-sm">
              {p}
            </li>
          ))}
        </ul>
        <Link to="/app" className="mt-10 inline-flex items-center gap-2 rounded-full bg-tomato px-5 py-3 text-sm font-semibold text-white">
          Open Tomato <ArrowRight size={14} />
        </Link>
      </section>
    </Shell>
  )
}

export function FeaturesHub() {
  return (
    <Shell>
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h1 className="font-display text-5xl">Features</h1>
        <p className="mt-4 max-w-xl text-lg text-ink-soft">The stack Strawberry puts on a homepage, shipped as Tomato chrome.</p>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {FEATURES.map((f) => (
            <Link key={f.slug} to={`/features/${f.slug}`} className="rounded-3xl border border-line bg-paper p-8">
              <h2 className="font-display text-3xl">{f.label}</h2>
              <p className="mt-3 text-ink-soft">{f.title}</p>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  )
}

export function BlogHub() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">Blog</h1>
        <div className="mt-10 divide-y divide-line border-y border-line">
          {POSTS.map((p) => (
            <Link key={p.slug} to={`/blog/${p.slug}`} className="block py-6 hover:text-tomato-dark">
              <h2 className="font-display text-2xl">{p.title}</h2>
              <p className="mt-2 text-sm text-ink-soft">{p.dek}</p>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  )
}

export function BlogPost() {
  const { slug } = useParams()
  const p = POSTS.find((x) => x.slug === slug)
  if (!p) {
    return (
      <Shell>
        <section className="px-5 py-20">
          <Link to="/blog">Blog</Link>
        </section>
      </Shell>
    )
  }
  const body =
    slug === 'coming-from-chatgpt'
      ? [
          'A chatbot tells you how to send the email. Tomato drafts it from the live tab and waits for you to send.',
          'Paste your best ChatGPT threads into Ripe’s memory. Save working prompts as skills. Connect the same apps. Try voice in Meetings.',
          'Then do the things a box cannot: form fills, scheduled routines, parallel tab research, a companion a teammate can reuse without seeing your private chats.',
        ]
      : slug === 'for-teams'
        ? [
            'Shared companions, skills, memory, and routines. Conversations stay private. Brand voice is a file you can edit.',
            'Unified billing, admin controls, spend caps. Start with two seats. Grove when you need SSO.',
          ]
        : slug === 'agents-vs-chatbots'
          ? [
              'Use a chatbot when the answer lives in the prompt. Use Tomato when the answer lives on five tabs, a CRM, and a calendar invite you have not pasted.',
              '“Summarize this article I pasted” is a chat task. “Read these sources, verify sites, build a sheet, draft a follow-up” is browser-agent work.',
            ]
          : [
              p.dek,
              'Open Tomato, describe the job in plain language, save what works as a skill, and put a routine on it if it should run without you.',
              'Ripe asks before send, purchase, or delete. Memory is markdown-style notes on this device.',
            ]
  return (
    <Shell>
      <article className="mx-auto max-w-3xl px-5 py-20">
        <p className="text-sm text-ink-soft">
          <Link to="/blog">Blog</Link>
        </p>
        <h1 className="mt-3 font-display text-5xl">{p.title}</h1>
        <p className="mt-4 text-lg text-ink-soft">{p.dek}</p>
        <div className="mt-10 space-y-5 text-[17px] leading-relaxed text-ink-soft">
          {body.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
        <Link to="/app" className="mt-10 inline-flex text-sm font-semibold text-tomato-dark">
          Launch Tomato →
        </Link>
      </article>
    </Shell>
  )
}

export function DownloadPage() {
  return (
    <Shell>
      <section className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-display text-5xl">Tomato is a browser you can open now.</h1>
        <p className="mt-4 text-ink-soft">
          Strawberry is a ~100MB desktop download. Tomato launches in this tab. Desktop is optional — for real webviews
          when a site blocks iframes.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/app" className="rounded-full bg-tomato px-6 py-3 text-sm font-semibold text-white">
            Launch in this browser
          </Link>
          <a href="#desktop" className="rounded-full border border-line bg-paper px-6 py-3 text-sm font-semibold">
            Desktop (Mac / Windows)
          </a>
        </div>
        <div id="desktop" className="mt-14 rounded-3xl border border-line bg-paper p-8 text-left text-sm leading-relaxed text-ink-soft">
          <h2 className="font-display text-2xl text-ink">Desktop</h2>
          <p className="mt-3">
            From the repo: <code className="rounded bg-cream px-1">npm run desktop</code>. macOS 11+ or Windows 10+, 64-bit.
            Optional import of bookmarks from a Chrome HTML export in the browser’s Import panel.
          </p>
        </div>
      </section>
    </Shell>
  )
}

export function ContactPage() {
  return (
    <Shell>
      <section className="mx-auto max-w-lg px-5 py-24">
        <h1 className="font-display text-5xl">Contact</h1>
        <p className="mt-4 text-ink-soft">hello@tomato.browser — or send a note. Nothing leaves this page except what you type.</p>
        <form
          className="mt-8 space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            alert('Saved locally. In production this would hit hello@tomato.browser.')
          }}
        >
          <input required placeholder="Your name" className="w-full rounded-xl border border-line bg-paper px-4 py-3" />
          <input required type="email" placeholder="Email" className="w-full rounded-xl border border-line bg-paper px-4 py-3" />
          <textarea required placeholder="Message" className="h-32 w-full rounded-xl border border-line bg-paper px-4 py-3" />
          <button type="submit" className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream">
            Send message
          </button>
        </form>
      </section>
    </Shell>
  )
}

export function SecurityPage() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">Security</h1>
        <p className="mt-6 text-lg text-ink-soft">
          Local-first. Chats, passwords, memory, transcripts, and keys stay on this device. Ripe asks before irreversible
          actions. Sensitive hosts can be excluded from companion access in Settings.
        </p>
        <ul className="mt-8 space-y-3 text-sm">
          <li className="rounded-2xl border border-line bg-paper p-5">Passwords are never collected by Tomato.</li>
          <li className="rounded-2xl border border-line bg-paper p-5">We do not train models on your browsing.</li>
          <li className="rounded-2xl border border-line bg-paper p-5">
            Report a vulnerability: security@tomato.browser — we do not run a credit meter, and we do not want a credit-sized incident either.
          </li>
        </ul>
      </section>
    </Shell>
  )
}

export function TeamsPage() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">Tomato for teams</h1>
        <p className="mt-6 text-lg text-ink-soft">
          Shared companions, skills, memory, and routines. Private threads. One invoice. Admin who can publish skills and
          cap spend — without a $250 “full-time” seat.
        </p>
        <div className="mt-8 grid gap-3">
          {['Shared sales / talent / ops companions', 'Skills as docs anyone can run', 'Shared memory on accounts and candidates', 'Routines that land in Slack before 8am'].map(
            (t) => (
              <p key={t} className="rounded-2xl border border-line bg-paper px-5 py-4">
                {t}
              </p>
            ),
          )}
        </div>
        <Link to="/pricing" className="mt-8 inline-block text-sm font-semibold text-tomato-dark">
          Vine pricing →
        </Link>
      </section>
    </Shell>
  )
}

export function BenchmarksPage() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">Benchmarks</h1>
        <p className="mt-6 text-lg text-ink-soft">
          Strawberry publishes 99.2 vs Comet and Atlas on their own suite, and ~78% on GAIA. Those are their numbers.
          Tomato’s claim is narrower: you can run the same class of workflow today, on your key, without a credit pack.
        </p>
        <div className="mt-8 overflow-hidden rounded-3xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper text-ink-soft">
              <tr>
                <th className="px-4 py-3">Check</th>
                <th className="px-4 py-3">Tomato</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Reads the live tab', 'Yes'],
                ['Multi-tab compare', 'Yes'],
                ['Skills you can edit', 'Yes'],
                ['Routines', 'Yes'],
                ['BYOK / no credits', 'Yes'],
                ['Launch without a 100MB dmg', 'Yes'],
              ].map((row) => (
                <tr key={row[0]} className="border-t border-line">
                  <td className="px-4 py-3">{row[0]}</td>
                  <td className="px-4 py-3 font-medium">{row[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Shell>
  )
}

export function GuideAgents() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">Browser agents vs chatbots</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink-soft">
          A chatbot answers in a box. A browser agent works on the pages and apps in front of you. If the finished output
          is an explanation, stay in chat. If it is a sheet, a CRM row, or a brief from five tabs, open Tomato.
        </p>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Ripe still asks before send. Agent mode can be switched off. ChatGPT still wins at rewriting a paragraph you
          already pasted.
        </p>
      </section>
    </Shell>
  )
}

export function GuideMcp() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">MCP in Tomato</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink-soft">
          Connect Gmail, Calendar, Slack, Notion, HubSpot, GitHub, Linear from the Connections panel. Register an MCP
          server when the catalog is not enough. Ripe uses the API when it is cleaner, and the live tab when the number
          only exists on the page.
        </p>
        <p className="mt-4 text-ink-soft">No JSON file to babysit. Revoke in Settings. Local-first until you choose a provider key.</p>
      </section>
    </Shell>
  )
}

export function GuideAgentic() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">What is an agentic browser?</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink-soft">
          A browser that can do work, not just show pages. It reads the screen, operates tabs, uses apps you are logged
          into, and finishes multi-step tasks while you do something else.
        </p>
        <p className="mt-4 text-ink-soft">
          Tomato is that category without a credit meter: companions, skills, routines, artifacts, meetings, connections.
        </p>
      </section>
    </Shell>
  )
}

export function Tutorials() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">Tutorials</h1>
        <ol className="mt-8 space-y-4 text-sm">
          <li className="rounded-2xl border border-line bg-paper p-5">
            <strong>What Tomato is.</strong> A full browser plus Ripe. Tabs, bookmarks, history — then intelligence.
          </li>
          <li className="rounded-2xl border border-line bg-paper p-5">
            <strong>Set up.</strong> Launch in this tab, or <code>npm run desktop</code>. Import a Chrome bookmarks HTML if you want.
          </li>
          <li className="rounded-2xl border border-line bg-paper p-5">
            <strong>Using Ripe.</strong> Cmd/Ctrl+E toggles the sidebar. Skills run on the current page. Agent mode lets Ripe navigate. Compare tabs reads every open page.
          </li>
        </ol>
        <Link to="/app" className="mt-8 inline-block text-sm font-semibold text-tomato-dark">
          Open the browser →
        </Link>
      </section>
    </Shell>
  )
}

export function ExpandedAbout() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">Why we’re building Tomato</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink-soft">
          Developer tools got an AI revolution. Everyone else still copy-pastes between Chrome and a chatbot. The right
          place for agents is the window where the work already lives.
        </p>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          Strawberry proved the category: companions, skills, routines, meetings, decks. They also proved the failure
          mode — a credit meter and a desktop-only download. Tomato is the same job, priced like software, launchable
          like a site.
        </p>
      </section>
    </Shell>
  )
}

export { FAQS }

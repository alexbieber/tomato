import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { MarketingFooter, MarketingNav } from './chrome'
import { cn } from '../lib/cn'

export function Pricing() {
  const plans = [
    {
      name: 'Seed',
      price: '$0',
      blurb: 'Discover what Ripe can automate for you.',
      items: ['Unlimited browsing', 'Ripe Lite on-device', 'Bring your own key', '1 companion', 'Local memory & skills'],
      cta: 'Launch Tomato',
      featured: false,
    },
    {
      name: 'Ripe',
      price: '$12',
      blurb: 'A full companion without a staffing-agency invoice.',
      items: ['Everything in Seed', 'Hosted models (optional)', '6 named companions', 'Skill library', 'Priority support'],
      cta: 'Start Ripe',
      featured: true,
    },
    {
      name: 'Vine',
      price: '$36',
      blurb: 'Shared skills and memory for a small team.',
      items: ['Everything in Ripe', 'Shared skill pool', 'Scheduled routines', 'Admin controls', 'Unified billing'],
      cta: 'Start Vine',
      featured: false,
    },
  ]

  return (
    <div className="bg-cream">
      <MarketingNav />
      <section className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-center text-sm font-medium text-tomato-dark">Start free. Upgrade if the work sticks.</p>
        <h1 className="mt-3 text-center font-display text-5xl md:text-6xl">Pricing without a credit meter.</h1>
        <p className="mx-auto mt-4 max-w-xl text-center text-ink-soft">
          Browsing is always free. Ripe uses your API key, or an optional hosted plan. No $10 per extra 1,000 credits.
        </p>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {plans.map((p) => (
            <article
              key={p.name}
              className={cn(
                'flex flex-col rounded-[28px] border p-7',
                p.featured ? 'border-ink bg-night text-cream' : 'border-line bg-paper',
              )}
            >
              <h2 className="text-sm font-semibold uppercase tracking-wider opacity-70">{p.name}</h2>
              <div className="mt-4 font-display text-5xl">
                {p.price}
                <span className="text-lg opacity-60">/mo</span>
              </div>
              <p className={cn('mt-3 text-sm', p.featured ? 'text-[#d9cfc6]' : 'text-ink-soft')}>{p.blurb}</p>
              <ul className="mt-6 flex-1 space-y-2 text-sm">
                {p.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-vine" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/app"
                className={cn(
                  'mt-8 rounded-full py-3 text-center text-sm font-semibold',
                  p.featured ? 'bg-tomato text-white' : 'bg-ink text-cream',
                )}
              >
                {p.cta}
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-ink-soft">
          Grove (custom) for sales, recruiting, and ops teams that want shared companions and SSO. Launch Tomato and we’ll
          meet you there.
        </p>
      </section>
      <MarketingFooter />
    </div>
  )
}

export function UseCases() {
  return (
    <div className="bg-cream">
      <MarketingNav />
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h1 className="font-display text-5xl">Use cases</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-soft">
          Multi-functional on purpose. Different teams, same browser, different skills.
        </p>
        <Link to="/use-cases" className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-tomato-dark">
          Open the hub <ArrowRight size={14} />
        </Link>
      </section>
      <MarketingFooter />
    </div>
  )
}

export function About() {
  return (
    <div className="bg-cream">
      <MarketingNav />
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">A browser built for agents, priced for humans.</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink-soft">
          The third browser war is not about faster JavaScript. It is about whether the window you already work in can
          finish the job.
        </p>
      </section>
      <MarketingFooter />
    </div>
  )
}

export function Privacy() {
  return (
    <div className="bg-cream">
      <MarketingNav />
      <section className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="font-display text-5xl">Privacy</h1>
        <p className="mt-6 leading-relaxed text-ink-soft">
          Keys, memory, skills, history, and bookmarks stay in your browser’s local storage. Tomato does not train models
          on your browsing. When you add a provider key, page text you send to Ripe goes only to that provider. Passwords
          are never collected by Tomato.
        </p>
      </section>
      <MarketingFooter />
    </div>
  )
}

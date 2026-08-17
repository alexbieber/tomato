import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Wordmark } from '../components/Logo'
import { cn } from '../lib/cn'
import { FEATURES, USE_CASES } from './catalog'

export function MarketingNav() {
  const [open, setOpen] = useState<'use' | 'feat' | null>(null)
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-cream/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link to="/" className="flex items-center gap-2">
          <Wordmark />
          <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-[10px] font-semibold tracking-wider text-ink-soft">
            BETA
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-[14px] text-ink-soft lg:flex">
          <div className="relative" onMouseEnter={() => setOpen('use')} onMouseLeave={() => setOpen(null)}>
            <NavLink to="/use-cases" className="hover:text-ink">
              Use cases
            </NavLink>
            {open === 'use' && (
              <div className="absolute left-0 top-full z-50 w-72 rounded-2xl border border-line bg-paper p-2 shadow-xl">
                {USE_CASES.map((c) => (
                  <Link key={c.slug} to={`/use-cases/${c.slug}`} className="block rounded-xl px-3 py-2 hover:bg-cream">
                    {c.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="relative" onMouseEnter={() => setOpen('feat')} onMouseLeave={() => setOpen(null)}>
            <NavLink to="/features" className="hover:text-ink">
              Features
            </NavLink>
            {open === 'feat' && (
              <div className="absolute left-0 top-full z-50 w-64 rounded-2xl border border-line bg-paper p-2 shadow-xl">
                {FEATURES.map((f) => (
                  <Link key={f.slug} to={`/features/${f.slug}`} className="block rounded-xl px-3 py-2 hover:bg-cream">
                    {f.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <NavLink to="/pricing" className={({ isActive }) => cn('hover:text-ink', isActive && 'text-ink font-medium')}>
            Pricing
          </NavLink>
          <NavLink to="/blog" className={({ isActive }) => cn('hover:text-ink', isActive && 'text-ink font-medium')}>
            Blog
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => cn('hover:text-ink', isActive && 'text-ink font-medium')}>
            About
          </NavLink>
          <NavLink to="/contact" className={({ isActive }) => cn('hover:text-ink', isActive && 'text-ink font-medium')}>
            Contact
          </NavLink>
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/download" className="hidden text-[14px] text-ink-soft hover:text-ink sm:block">
            Download
          </Link>
          <Link to="/app" className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-cream hover:bg-night">
            Launch Tomato
          </Link>
        </div>
      </div>
    </header>
  )
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <Wordmark />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-soft">
            A browser with agents that can see your tabs, run skills you own, and finish the work — without a credit
            meter.
          </p>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Product</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/use-cases" className="hover:text-tomato-dark">Use cases</Link></li>
            <li><Link to="/features" className="hover:text-tomato-dark">Features</Link></li>
            <li><Link to="/pricing" className="hover:text-tomato-dark">Pricing</Link></li>
            <li><Link to="/download" className="hover:text-tomato-dark">Download</Link></li>
            <li><Link to="/app" className="hover:text-tomato-dark">Open the browser</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Company</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-tomato-dark">About</Link></li>
            <li><Link to="/blog" className="hover:text-tomato-dark">Blog</Link></li>
            <li><Link to="/contact" className="hover:text-tomato-dark">Contact</Link></li>
            <li><Link to="/teams" className="hover:text-tomato-dark">Teams</Link></li>
            <li><Link to="/benchmarks" className="hover:text-tomato-dark">Benchmarks</Link></li>
            <li><Link to="/tutorials" className="hover:text-tomato-dark">Tutorials</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Legal</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/privacy" className="hover:text-tomato-dark">Privacy</Link></li>
            <li><Link to="/security" className="hover:text-tomato-dark">Security</Link></li>
            <li><Link to="/guides/mcp" className="hover:text-tomato-dark">MCP</Link></li>
            <li><Link to="/guides/agents-vs-chatbots" className="hover:text-tomato-dark">Agents vs chatbots</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line px-5 py-5 text-center text-xs text-ink-soft">
        © {new Date().getFullYear()} Tomato Browser.
      </div>
    </footer>
  )
}

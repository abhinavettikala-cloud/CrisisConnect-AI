import React, { useState } from 'react';
import { ShieldAlert, Menu, X, ArrowRight } from 'lucide-react';

const NAV_LINKS = [
  { href: '#problem', label: 'Problem' },
  { href: '#agents', label: 'Agents' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#demo', label: 'Live Demo' },
  { href: '#tech', label: 'Tech' },
];

export function LandingNavbar({ onLaunch }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#070B14]/92">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="#hero"
          className="inline-flex items-center gap-2.5 text-white font-display font-bold text-base tracking-tight whitespace-nowrap shrink-0"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-400">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          </span>
          <span>Emergency Response Swarm</span>
        </a>

        {/* Zone 2: 5 single-line anchor links */}
        <nav aria-label="Primary landing navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="hidden sm:flex items-center shrink-0">
          <button
            type="button"
            onClick={onLaunch}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.35)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Launch Command Center</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#070B14] px-6 py-4 space-y-3">
          <nav className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-sm font-medium text-slate-200 hover:text-cyan-300"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onLaunch();
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300"
          >
            <span>Launch Command Center</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </header>
  );
}

export default LandingNavbar;

import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export function LandingFooter({ onLaunch }) {
  return (
    <footer className="relative z-10 border-t border-slate-800/80 bg-[#070B14]/95 py-12 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 text-white font-display font-bold text-base">
            <ShieldAlert className="w-5 h-5 text-cyan-400" aria-hidden="true" />
            <span>Emergency Response Swarm</span>
          </div>
          <p className="text-xs text-slate-400">
            Challenge: Autonomous Emergency Response &amp; Supply Chain Logistics Swarm
          </p>
          <p className="text-xs text-amber-300/90">
            Disclaimer: Demonstration system using simulated data. Never rely on mock weather, GPS, or unverified route feeds in live emergencies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm">
          <button
            type="button"
            onClick={onLaunch}
            className="text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
          >
            Launch Command Center
          </button>
          <Link to="/login" className="text-slate-300 hover:text-white transition-colors">
            Operator Login
          </Link>
          <a href="#hero" className="text-slate-400 hover:text-white transition-colors">
            Back to Top
          </a>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;

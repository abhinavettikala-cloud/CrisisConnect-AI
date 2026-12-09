import React from 'react';
import { ArrowRight, PlayCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export function HeroSection({ onLaunch, is3DActive }) {
  return (
    <section
      id="hero"
      data-scene-section="hero"
      className="relative min-h-[calc(100vh-4rem)] flex items-center py-16 sm:py-24 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 space-y-6"
        >
          <p className="text-xs font-mono tracking-wide text-cyan-300">
            Multi-Agent Disaster Logistics · Human-in-the-Loop Dispatch
          </p>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-white leading-[1.08]">
            Autonomous Emergency Response and Supply Chain Logistics Swarm
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            Seven specialised AI agents that monitor weather, assess emergencies, find supplies,
            pick vehicles, plan safe routes and coordinate relief deliveries, with a human
            approving every dispatch.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onLaunch}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 shadow-[0_0_28px_rgba(34,211,238,0.35)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Launch Command Center</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <a
              href="#demo"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-slate-100 bg-[#0D1424]/90 border border-slate-700 hover:border-cyan-400/60 hover:text-cyan-200 transition-all whitespace-nowrap"
            >
              <PlayCircle className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <span>Watch Live Demo</span>
            </a>
          </div>

          {/* Live-style stat strip clearly labelled Demo data */}
          <div className="pt-6 max-w-2xl">
            <div className="landing-card rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-800">
                <span className="text-xs font-medium text-slate-400">
                  Operational Swarm Snapshot
                </span>
                <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                  Demo data
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums">
                    7
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Emergencies Handled</p>
                </div>
                <div>
                  <p className="font-display text-xl sm:text-2xl font-bold text-cyan-300 tabular-nums">
                    21,497
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Relief Units Routed</p>
                </div>
                <div>
                  <p className="font-display text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums">
                    7 / 7
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">AI Agents Online</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right visual framing column — lets the 3D globe breathe on desktop, shows crisp static graphic on fallback */}
        <div className="lg:col-span-5 flex flex-col items-end justify-center">
          {!is3DActive && (
            <div className="w-full max-w-md landing-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Global Relief Telemetry</span>
                <span className="text-[11px] font-mono text-slate-400">Static View (2D Fallback)</span>
              </div>
              <div className="relative h-56 rounded-xl bg-gradient-to-br from-[#0B1730] via-[#0E2448] to-[#070B14] border border-cyan-500/25 flex items-center justify-center overflow-hidden">
                <div className="w-40 h-40 rounded-full border border-cyan-400/35 flex items-center justify-center">
                  <div className="w-28 h-28 rounded-full border border-blue-400/40 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-cyan-400/15 border border-cyan-300/50" />
                  </div>
                </div>
                <span className="absolute top-6 left-10 text-[11px] font-mono text-red-400">● Flood Zone</span>
                <span className="absolute bottom-8 right-10 text-[11px] font-mono text-blue-400">● WH-01 Hub</span>
                <span className="absolute top-12 right-8 text-[11px] font-mono text-orange-400">● Convoy VEH-02</span>
              </div>
              <p className="text-xs text-slate-400">
                WebGL or full motion is disabled on this device. All interactive features and Command Center workflows remain fully available.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default HeroSection;

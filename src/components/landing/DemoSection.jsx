import React, { useState } from 'react';
import { ArrowRight, Play, CheckCircle2, AlertTriangle, Package, Truck, ShieldCheck } from 'lucide-react';

const DEMO_STEPS = [
  'Emergency Assessment Agent: Classified Riverbend Village Flood (500 residents) as Critical (94/100).',
  'Weather Agent: Heavy monsoon rainfall 48 mm/hr (Simulated Weather Feed — Demo).',
  'Supply Agent: Reserved 200 food packets, 500 water bottles, 50 first-aid kits at WH-01.',
  'Vehicle Agent: Selected VEH-01 (Atlas 4x4 Amphibian Rover, 94% fuel, 3,500 kg capacity).',
  'Route Agent: Computed 14.8 km elevated bypass (ETA 34 min) — Safety labelled Unverified.',
  'Coordinator Agent: Delivery plan PLN-2001 compiled and awaiting human approval.',
];

export function DemoSection({ onLaunch }) {
  const [simStep, setSimStep] = useState(0);
  const [running, setRunning] = useState(false);

  const runPreview = () => {
    setRunning(true);
    setSimStep(1);
    let current = 1;
    const timer = setInterval(() => {
      current += 1;
      setSimStep(current);
      if (current >= DEMO_STEPS.length) {
        clearInterval(timer);
        setRunning(false);
      }
    }, 360);
  };

  return (
    <section
      id="demo"
      data-scene-section="demo"
      className="relative py-24 sm:py-32 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-cyan-400 mb-3">Interactive Scenario Preview</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Scenario: Flood Hits Riverbend Village of 500 People
            </h2>
            <p className="mt-3 text-base text-slate-300 leading-relaxed">
              Test how the swarm turns an urgent field request—200 food packets, 500 water bottles, and 50 first-aid kits—into an auditable dispatch plan inside the Command Center.
            </p>
          </div>
          <span className="text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded self-start lg:self-auto">
            Demo data · Simulated scenario
          </span>
        </div>

        {/* Framed interactive dashboard preview */}
        <div className="landing-card rounded-2xl overflow-hidden border border-cyan-500/30 shadow-2xl">
          {/* Mock browser/command bar */}
          <div className="px-5 py-3.5 bg-[#0A1120] border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-cyan-300">REQ-2001</span>
              <span className="text-xs text-slate-400">Riverbend Village, Sector 4 · Flood</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={runPreview}
                disabled={running}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{running ? 'Running Swarm...' : simStep > 0 ? 'Replay Swarm Preview' : 'Run Swarm Preview'}</span>
              </button>
              <button
                type="button"
                onClick={onLaunch}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                <span>Open Full Command Center</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Incident Brief */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-xl bg-[#0D1628] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Incoming Relief Request</span>
                  <span className="text-xs font-medium text-red-400 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded">
                    Critical Priority
                  </span>
                </div>
                <p className="text-sm text-slate-300">
                  Flash flood embankment breach affecting <strong className="text-white">500 residents</strong> in Riverbend Village.
                </p>
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-[#070B14] border border-slate-800">
                    <p className="font-display text-lg font-bold text-white tabular-nums">200</p>
                    <p className="text-[11px] text-slate-400">Food Packets</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#070B14] border border-slate-800">
                    <p className="font-display text-lg font-bold text-cyan-300 tabular-nums">500</p>
                    <p className="text-[11px] text-slate-400">Water Bottles</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#070B14] border border-slate-800">
                    <p className="font-display text-lg font-bold text-orange-300 tabular-nums">50</p>
                    <p className="text-[11px] text-slate-400">First-Aid Kits</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0D1628] border border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Package className="w-4 h-4 text-blue-400" aria-hidden="true" />
                  <span>Proposed Fulfillment Summary</span>
                </div>
                <div className="text-xs text-slate-300 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Warehouse</span>
                    <span className="font-mono text-white">WH-01 Central Metro Hub</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Assigned Vehicle</span>
                    <span className="font-mono text-white">VEH-01 Amphibian Rover</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Estimated Transit</span>
                    <span className="font-mono text-cyan-300 tabular-nums">14.8 km · 34 min ETA</span>
                  </div>
                  <div className="flex justify-between items-center pt-1">
                    <span className="text-slate-400">Route Safety</span>
                    <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Unverified (no live sensor feed)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live Agent Execution Trace */}
            <div className="lg:col-span-7 p-5 rounded-xl bg-[#070B14] border border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
                  <span className="text-xs font-mono text-slate-300">Swarm Coordination Output</span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {simStep === 0 ? 'Click Run Swarm Preview' : `${Math.min(simStep, DEMO_STEPS.length)} / ${DEMO_STEPS.length} Agents Completed`}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {DEMO_STEPS.map((line, i) => {
                    const done = simStep > i;
                    return (
                      <div
                        key={line}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs transition-all ${
                          done
                            ? 'bg-slate-900/90 border-cyan-500/30 text-slate-200'
                            : 'bg-slate-900/30 border-slate-800/70 text-slate-500'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            done ? 'text-emerald-400' : 'text-slate-700'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-mono leading-relaxed">{line}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-amber-300">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Human administrator approval required in Command Center to release VEH-01.</span>
                </div>
                <button
                  type="button"
                  onClick={onLaunch}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Approve & Dispatch in App →</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default DemoSection;

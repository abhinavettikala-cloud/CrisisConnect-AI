import React from 'react';
import { RadioTower, Clock, RouteOff } from 'lucide-react';

const PROBLEMS = [
  {
    number: '01',
    icon: RadioTower,
    title: 'Fragmented Information During Disasters',
    description:
      'Weather advisories, shelter requests, warehouse counts, and vehicle availability sit in disconnected spreadsheets and radio logs while conditions shift every minute.',
    impact: 'Creates blind spots across regional hubs and slows triage for isolated communities.',
  },
  {
    number: '02',
    icon: Clock,
    title: 'Slow Manual Coordination',
    description:
      'Matching affected populations to food, water, medical stock, and terrain-capable trucks by hand consumes critical hours during the first 24-hour golden window.',
    impact: 'Delays life-saving shipments and leads to mismatched or over-allocated supplies.',
  },
  {
    number: '03',
    icon: RouteOff,
    title: 'Unsafe or Inefficient Routes',
    description:
      'Dispatchers lack rapid synthesis of storm bands, terrain constraints, and road-hazard verification—putting relief drivers at risk or stranding cargo.',
    impact: 'Explicit Verified vs. Unverified route labelling ensures humans never dispatch blindly.',
  },
];

export function ProblemSection() {
  return (
    <section
      id="problem"
      data-scene-section="problem"
      className="relative py-24 sm:py-32 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-mono text-orange-400 mb-3">Why Traditional Relief Stalls</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Three Critical Bottlenecks in Disaster Supply Chains
          </h2>
          <p className="mt-4 text-base text-slate-300 leading-relaxed">
            When floods, wildfires, or cyclones strike, relief supply exists—the breakdown happens in coordinating data, stock, vehicles, and safe corridors fast enough.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PROBLEMS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.number} className="landing-card rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="font-mono text-xs text-slate-400">{item.number}.</span>
                    <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/25 text-red-400">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-3 text-sm text-slate-300 leading-relaxed">{item.description}</p>
                </div>
                <p className="mt-5 pt-4 border-t border-slate-800 text-xs text-slate-400 leading-relaxed">
                  {item.impact}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ProblemSection;

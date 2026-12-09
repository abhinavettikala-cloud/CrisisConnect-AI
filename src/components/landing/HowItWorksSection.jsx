import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Request Registered',
    actor: 'Field / Ops Intake',
    detail: 'An emergency request arrives with location, disaster type, affected people, and essential supply counts.',
  },
  {
    step: '02',
    title: 'Emergency Agent Sets Priority',
    actor: 'Emergency Assessment Agent',
    detail: 'Scores severity and classifies urgency from Critical to Low so high-impact zones receive first response.',
  },
  {
    step: '03',
    title: 'Weather Agent Checks Conditions',
    actor: 'Weather Intelligence Agent',
    detail: 'Evaluates rainfall, wind gusts, and storm advisories along the affected corridor with source timestamps.',
  },
  {
    step: '04',
    title: 'Supply Agent Finds Stock',
    actor: 'Supply Allocation Agent',
    detail: 'Locates nearest warehouse stock across food, water, and medical items while preserving safety thresholds.',
  },
  {
    step: '05',
    title: 'Vehicle Agent Selects a Vehicle',
    actor: 'Vehicle Dispatch Agent',
    detail: 'Picks an available vehicle matching terrain, fuel level, and cargo capacity (e.g., 4x4 Amphibian Rover).',
  },
  {
    step: '06',
    title: 'Route Agent Plans the Route',
    actor: 'Route Optimization Agent',
    detail: 'Computes waypoints and ETA, explicitly marking safety status as Verified or Unverified.',
  },
  {
    step: '07',
    title: 'Coordinator Builds Delivery Plan',
    actor: 'Swarm Coordinator Agent',
    detail: 'Assembles every agent decision into one auditable delivery proposal and halts if any agent failed.',
  },
  {
    step: '08',
    title: 'Administrator Approves',
    actor: 'Human-in-the-Loop Gate',
    isHumanGate: true,
    detail: 'An authorised human commander reviews stock, vehicle, and route safety before clicking Approve Dispatch.',
  },
  {
    step: '09',
    title: 'Delivery Agent Dispatches & Tracks',
    actor: 'Delivery Tracking Agent',
    detail: 'Releases the convoy, tracks simulated/live GPS milestones, and logs shelter receipt confirmation.',
  },
];

export function HowItWorksSection({ activeStepIndex = 0, onSelectStep }) {
  return (
    <section
      id="how-it-works"
      data-scene-section="howitworks"
      className="relative py-24 sm:py-32 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-mono text-cyan-400 mb-3">Autonomous Workflow · Human Command</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            How the Swarm Coordinates Every Relief Dispatch
          </h2>
          <p className="mt-4 text-base text-slate-300 leading-relaxed">
            Scroll through or select any stage below. Each step lights its corresponding agent orb in the 3D network and sends a signal pulse toward the Coordinator hub.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive step sequence */}
          <div className="lg:col-span-7 space-y-3">
            {WORKFLOW_STEPS.map((item, idx) => {
              const isActive = idx === activeStepIndex;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => onSelectStep?.(idx)}
                  className={`w-full text-left rounded-xl p-4 sm:p-5 transition-all cursor-pointer border ${
                    item.isHumanGate
                      ? isActive
                        ? 'bg-amber-500/15 border-amber-400/70'
                        : 'bg-[#0D1424]/90 border-amber-500/35 hover:border-amber-400/60'
                      : isActive
                        ? 'bg-cyan-500/12 border-cyan-400/70'
                        : 'bg-[#0A101E]/85 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`font-mono text-xs font-semibold px-2 py-1 rounded shrink-0 ${
                        item.isHumanGate
                          ? 'bg-amber-500/20 text-amber-300'
                          : isActive
                            ? 'bg-cyan-400 text-slate-950'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.step}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                          <span>{item.title}</span>
                          {item.isHumanGate && (
                            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                          )}
                        </h3>
                        <span className="text-xs font-mono text-slate-400">{item.actor}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sticky summary card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="landing-card rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-cyan-400">
                  Active Stage {WORKFLOW_STEPS[activeStepIndex]?.step || '01'} / 09
                </span>
                <span className="text-xs text-slate-400">
                  {WORKFLOW_STEPS[activeStepIndex]?.actor}
                </span>
              </div>

              <h3 className="font-display text-2xl font-bold text-white">
                {WORKFLOW_STEPS[activeStepIndex]?.title}
              </h3>

              <p className="text-sm text-slate-300 leading-relaxed">
                {WORKFLOW_STEPS[activeStepIndex]?.detail}
              </p>

              <div className="pt-4 border-t border-slate-800">
                <p className="text-xs font-semibold text-slate-200 mb-2">
                  Safety Invariant
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  No vehicle is ever dispatched autonomously. The Swarm Coordinator pauses at Step 08 until an authenticated administrator inspects stock allocation, vehicle readiness, and Verified/Unverified route safety.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;

import React from 'react';
import { ArrowRight, ShieldCheck, AlertOctagon } from 'lucide-react';
import GlassCard from '../common/GlassCard';

const PIPELINE = [
  { id: 'AGT-EMERGENCY', label: 'Emergency' },
  { id: 'AGT-WEATHER', label: 'Weather' },
  { id: 'AGT-SUPPLY', label: 'Supply' },
  { id: 'AGT-VEHICLE', label: 'Vehicle' },
  { id: 'AGT-ROUTE', label: 'Route' },
  { id: 'AGT-COORDINATOR', label: 'Coordinator' },
  { id: 'HUMAN-GATE', label: 'Admin Approval', isGate: true },
  { id: 'AGT-DELIVERY', label: 'Delivery' },
];

export function AgentWorkflow({ agents = [], onSelectAgent }) {
  const byId = {};
  agents.forEach((a) => {
    byId[a.agentId] = a;
  });

  return (
    <GlassCard className="p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
          Swarm Execution Pipeline
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Emergency → Weather → Supply → Vehicle → Route → Coordinator → Admin Approval → Delivery
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {PIPELINE.map((stage, idx) => {
          const ag = byId[stage.id];
          const isFailed = ag?.status === 'Failed';
          return (
            <React.Fragment key={stage.id}>
              <button
                type="button"
                disabled={!ag}
                onClick={() => ag && onSelectAgent?.(ag)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                  stage.isGate
                    ? 'bg-amber-500/12 border-amber-500/40 text-amber-700 dark:text-amber-300 cursor-default'
                    : isFailed
                      ? 'bg-red-500/15 border-red-500/50 text-red-600 dark:text-red-300 cursor-pointer'
                      : 'bg-slate-100 dark:bg-[#081020] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-cyan-500/50 cursor-pointer'
                }`}
              >
                {stage.isGate && <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />}
                {isFailed && <AlertOctagon className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />}
                <span>{stage.label}</span>
                {isFailed && <span className="text-[10px] font-mono">(Failed)</span>}
              </button>
              {idx < PIPELINE.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </GlassCard>
  );
}

export default AgentWorkflow;

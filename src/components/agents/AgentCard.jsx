import React from 'react';
import { FileText, AlertOctagon, Wrench } from 'lucide-react';
import GlassCard from '../common/GlassCard';
import StatusBadge from '../common/StatusBadge';
import { formatTimestamp } from '../../utils/formatters';

export function AgentCard({ agent, selected, onSelect, onToggleFault, isMock }) {
  const isFailed = agent.status === 'Failed';

  return (
    <GlassCard
      hover
      className={`p-5 flex flex-col justify-between gap-4 ${
        isFailed
          ? 'border-red-500/60 bg-red-500/[0.04]'
          : selected
            ? 'border-cyan-400/70 ring-1 ring-cyan-400/30'
            : ''
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {agent.agentId}
            </span>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {agent.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{agent.role}</p>
          </div>
          <StatusBadge status={agent.status} />
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {agent.description}
        </p>

        {isFailed ? (
          <div className="p-2.5 rounded-lg bg-red-500/12 border border-red-500/40 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
            <AlertOctagon className="w-4 h-4 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>Agent Failed:</strong> {agent.errorMessage || 'Upstream telemetry unavailable.'}
            </span>
          </div>
        ) : (
          <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Current Task</p>
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-0.5">
              {agent.currentTask}
            </p>
          </div>
        )}

        {Array.isArray(agent.recentDecisions) && agent.recentDecisions.length > 0 && (
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Recent Decision
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
              {agent.recentDecisions[0]}
            </p>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
        <span className="font-mono text-slate-500 dark:text-slate-400">
          Last run: {formatTimestamp(agent.lastExecutionTime)}
        </span>
        <div className="flex items-center gap-2">
          {isMock && onToggleFault && (
            <button
              type="button"
              onClick={() => onToggleFault(agent.agentId)}
              title={isFailed ? 'Recover agent' : 'Simulate agent failure'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                isFailed
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                  : 'text-slate-500 hover:text-red-500 hover:bg-red-500/10'
              }`}
            >
              <Wrench className="w-3 h-3" aria-hidden="true" />
              <span>{isFailed ? 'Recover' : 'Test Fault'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelect?.(agent)}
            className="inline-flex items-center gap-1 font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Logs ({agent.logs?.length || 0})</span>
          </button>
        </div>
      </div>
    </GlassCard>
  );
}

export default AgentCard;

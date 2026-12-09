import React from 'react';
import GlassCard from '../common/GlassCard';
import StatusBadge from '../common/StatusBadge';
import { formatTimestamp } from '../../utils/formatters';

export function AgentTimeline({ logs = [], filterAgentId = 'ALL', onFilterChange, agents = [] }) {
  const visibleLogs =
    filterAgentId === 'ALL' ? logs : logs.filter((l) => l.agentId === filterAgentId);

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Readable Decision Timeline
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Auditable event trace fed directly from agent execution logs
          </p>
        </div>

        <select
          aria-label="Filter timeline by agent"
          value={filterAgentId}
          onChange={(e) => onFilterChange?.(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
        >
          <option value="ALL">All 7 Agents</option>
          {agents.map((a) => (
            <option key={a.agentId} value={a.agentId}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {visibleLogs.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          No agent logs available for this selection.
        </p>
      ) : (
        <ol className="space-y-3">
          {visibleLogs.map((log) => {
            const isError = log.status === 'Failed' || log.level === 'error';
            return (
              <li
                key={log.id}
                className={`p-3.5 rounded-lg border text-xs space-y-1.5 ${
                  isError
                    ? 'bg-red-500/10 border-red-500/40'
                    : 'bg-slate-50 dark:bg-[#081020] border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {log.agentName}
                    </span>
                    <span className="font-mono text-[11px] text-cyan-600 dark:text-cyan-400">
                      {log.requestId}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={isError ? 'Failed' : 'Completed'} />
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {formatTimestamp(log.timestamp)}
                    </span>
                  </div>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-mono text-[12px]">
                  {log.message}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </GlassCard>
  );
}

export default AgentTimeline;

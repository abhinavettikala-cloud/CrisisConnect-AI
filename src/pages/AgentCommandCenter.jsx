import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { RefreshCw, AlertOctagon } from 'lucide-react';
import agentService from '../services/agentService';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSocketEvent } from '../hooks/useSocketEvent';
import AgentCard from '../components/agents/AgentCard';
import AgentWorkflow from '../components/agents/AgentWorkflow';
import AgentTimeline from '../components/agents/AgentTimeline';
import Modal from '../components/common/Modal';
import StatusBadge from '../components/common/StatusBadge';
import { formatTimestamp } from '../utils/formatters';

const AgentNetwork3D = lazy(() => import('../components/three/AgentNetwork3D'));

export default function AgentCommandCenter() {
  const { mockMode, quality3D } = useAuth();
  const reducedMotion = useReducedMotion();

  const [agents, setAgents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [timelineFilter, setTimelineFilter] = useState('ALL');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, logsRes] = await Promise.all([
        agentService.getStatus(),
        agentService.getLogs(),
      ]);
      if (statusRes.success) setAgents(statusRes.data || []);
      if (logsRes.success) setLogs(logsRes.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, mockMode]);

  useSocketEvent('agentStatusUpdated', loadData);
  useSocketEvent('deliveryPlanGenerated', loadData);

  const handleToggleFault = (agentId) => {
    agentService.toggleSimulatedFailure(agentId);
    loadData();
  };

  const failedAgents = agents.filter((a) => a.status === 'Failed');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              AI Agent Command Center
            </h1>
            {mockMode && (
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                Demo data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Inspect all seven specialised agents, interact with the 3D swarm topology, and audit every execution decision.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Swarm</span>
        </button>
      </div>

      {/* Honest Failure Alert Banner (Section 11) */}
      {failedAgents.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl bg-red-500/12 border border-red-500/40 text-xs text-red-700 dark:text-red-200"
        >
          <AlertOctagon className="w-5 h-5 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Degraded Swarm State — {failedAgents.length} Agent{failedAgents.length > 1 ? 's' : ''} Failed
            </p>
            <p className="mt-0.5">
              {failedAgents.map((a) => `${a.name} (${a.errorMessage || 'Telemetry missing'})`).join(' · ')}. Autonomous planning will pause and surface this error instead of showing a false success state.
            </p>
          </div>
        </div>
      )}

      {/* Visual Workflow Pipeline */}
      <AgentWorkflow agents={agents} onSelectAgent={(ag) => setSelectedAgent(ag)} />

      {/* Interactive 3D Agent Network */}
      <Suspense
        fallback={
          <div className="h-80 rounded-xl bg-slate-900 flex items-center justify-center text-xs text-slate-400">
            Loading 3D agent swarm network...
          </div>
        }
      >
        <AgentNetwork3D
          agents={agents}
          selectedAgentId={selectedAgent?.agentId}
          onSelectAgent={(ag) => setSelectedAgent(ag)}
          quality={quality3D}
          reducedMotion={reducedMotion}
        />
      </Suspense>

      {/* Seven Agent Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {agents.map((agent) => (
          <AgentCard
            key={agent.agentId}
            agent={agent}
            selected={selectedAgent?.agentId === agent.agentId}
            onSelect={(ag) => setSelectedAgent(ag)}
            onToggleFault={mockMode ? handleToggleFault : null}
            isMock={mockMode}
          />
        ))}
      </div>

      {/* Readable Decision Timeline */}
      <AgentTimeline
        logs={logs}
        agents={agents}
        filterAgentId={timelineFilter}
        onFilterChange={setTimelineFilter}
      />

      {/* Agent Log Inspector Modal */}
      <Modal
        open={Boolean(selectedAgent)}
        onClose={() => setSelectedAgent(null)}
        title={selectedAgent?.name || ''}
        subtitle={selectedAgent ? `${selectedAgent.agentId} · ${selectedAgent.role}` : ''}
      >
        {selectedAgent && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedAgent.status} />
              <span className="font-mono text-xs text-slate-500">
                Last execution: {formatTimestamp(selectedAgent.lastExecutionTime)}
              </span>
            </div>

            {selectedAgent.status === 'Failed' && (
              <div className="p-3 rounded-lg bg-red-500/12 border border-red-500/40 text-xs text-red-600 dark:text-red-300">
                <strong>Error:</strong> {selectedAgent.errorMessage || 'Upstream service unavailable.'}
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                Execution Logs
              </h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {(selectedAgent.logs || []).map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-mono text-[11px] text-slate-500">
                      <span>{log.requestId}</span>
                      <span>{formatTimestamp(log.timestamp)}</span>
                    </div>
                    <p className="font-mono text-slate-800 dark:text-slate-200">{log.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

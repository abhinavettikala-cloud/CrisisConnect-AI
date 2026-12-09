import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  Cpu,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  Search,
  AlertCircle,
} from 'lucide-react';
import requestService from '../services/requestService';
import agentService from '../services/agentService';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/common/GlassCard';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import PriorityBadge from '../components/common/PriorityBadge';
import StatusBadge from '../components/common/StatusBadge';
import EmergencyRequestForm from '../components/forms/EmergencyRequestForm';
import { formatNumber, formatTimestamp } from '../utils/formatters';

const PRIORITY_FILTERS = ['All', 'Critical', 'High', 'Medium', 'Low'];
const STATUS_FILTERS = ['All', 'Pending', 'In Progress', 'Completed'];

export default function Emergencies() {
  const { globalSearch = '', refreshAlerts } = useOutletContext() || {};
  const { mockMode, user } = useAuth();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [localSearch, setLocalSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedReq, setSelectedReq] = useState(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [approving, setApproving] = useState(false);
  const [toast, setToast] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await requestService.getAll();
      if (res.success) {
        setRequests(res.data || []);
      } else {
        setError(res.error || 'Failed to load emergency requests.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests, mockMode]);

  const combinedSearch = (localSearch || globalSearch || '').trim().toLowerCase();

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (priorityFilter !== 'All' && r.priority !== priorityFilter) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (combinedSearch) {
        const hay = `${r.requestId} ${r.emergencyId} ${r.location} ${r.disasterType} ${r.status}`.toLowerCase();
        if (!hay.includes(combinedSearch)) return false;
      }
      return true;
    });
  }, [requests, priorityFilter, statusFilter, combinedSearch]);

  const handleCreate = async (payload) => {
    setSubmitting(true);
    try {
      const res = await requestService.create(payload);
      if (res.success && res.data) {
        setRequests((prev) => [res.data, ...prev]);
        setCreateOpen(false);
        setToast(`Registered relief request ${res.data.requestId}.`);
        refreshAlerts?.();
      } else {
        setError(res.error || 'Failed to register request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyze = async (reqItem) => {
    setAnalyzing(true);
    setAnalysisError('');
    try {
      const res = await agentService.analyzeEmergency(reqItem.requestId);
      if (res.success && res.data) {
        const updated = { ...reqItem, aiPlan: res.data };
        setSelectedReq(updated);
        setRequests((prev) => prev.map((r) => (r.requestId === reqItem.requestId ? updated : r)));
        setToast(`AI swarm generated delivery plan ${res.data.planId}. Review and approve dispatch.`);
      } else {
        setAnalysisError(res.error || 'AI agent analysis failed.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDecision = async (approved) => {
    if (!selectedReq) return;
    setApproving(true);
    setAnalysisError('');
    try {
      const res = await agentService.approveDelivery({
        requestId: selectedReq.requestId,
        approved,
        adminName: user?.name || 'Ops Admin',
      });
      if (res.success && res.data) {
        const updatedReq = res.data.request || {
          ...selectedReq,
          status: approved ? 'In Progress' : selectedReq.status,
        };
        setSelectedReq(updatedReq);
        setRequests((prev) =>
          prev.map((r) => (r.requestId === updatedReq.requestId ? updatedReq : r))
        );
        setConfirmApproveOpen(false);
        setToast(
          approved
            ? `Dispatch approved (${res.data.delivery?.deliveryId || 'Active'}). Vehicle is now on the way.`
            : `Delivery plan for ${selectedReq.requestId} was rejected by administrator.`
        );
        refreshAlerts?.();
      } else {
        setAnalysisError(res.error || 'Failed to record dispatch decision.');
      }
    } finally {
      setApproving(false);
    }
  };

  const columns = [
    {
      key: 'requestId',
      label: 'Request ID',
      sortable: true,
      render: (r) => (
        <div>
          <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
            {r.requestId}
          </span>
          {r.isDemoScenario && (
            <span className="ml-2 text-[10px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded">
              Scenario
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'location',
      label: 'Location & Disaster',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{r.location}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{r.disasterType}</p>
        </div>
      ),
    },
    {
      key: 'affectedPeople',
      label: 'Affected',
      sortable: true,
      align: 'right',
      render: (r) => <span className="font-mono">{formatNumber(r.affectedPeople)}</span>,
    },
    {
      key: 'supplies',
      label: 'Requested Supplies',
      render: (r) => (
        <span className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
          {r.requestedSupplies?.foodPackets || 0} food · {r.requestedSupplies?.waterBottles || 0} water ·{' '}
          {r.requestedSupplies?.firstAidKits || 0} kits
        </span>
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      render: (r) => <PriorityBadge priority={r.priority} />,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'action',
      label: 'Action',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setAnalysisError('');
            setSelectedReq(r);
          }}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 transition-colors cursor-pointer whitespace-nowrap"
        >
          {r.aiPlan && !r.aiPlan.approvedBy && !r.aiPlan.rejected ? 'Review Plan' : 'Inspect / AI'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Emergency Requests
            </h1>
            {mockMode && (
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                Demo data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Register incoming relief requests, run the 7-agent swarm planner, and explicitly approve or reject every dispatch.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Relief Request</span>
        </button>
      </div>

      {toast && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast('')}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters & Search */}
      <GlassCard className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Priority:</span>
          {PRIORITY_FILTERS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                priorityFilter === p
                  ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/40'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter requests..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 w-44"
            />
          </div>
        </div>
      </GlassCard>

      {loading ? (
        <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800/60 animate-pulse" />
      ) : (
        <DataTable
          columns={columns}
          data={filteredRequests}
          rowKey="requestId"
          initialSort={{ key: 'requestId', direction: 'asc' }}
          onRowClick={(r) => {
            setAnalysisError('');
            setSelectedReq(r);
          }}
          emptyTitle="No emergency requests match these filters"
          emptyDescription="Reset your filters or register a new field relief request."
        />
      )}

      {/* Create Request Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register Emergency Relief Request"
        subtitle="Creates a validated field request ready for AI agent swarm analysis."
      >
        <EmergencyRequestForm
          onSubmit={handleCreate}
          onCancel={() => setCreateOpen(false)}
          submitting={submitting}
        />
      </Modal>

      {/* Request Detail & AI Analysis Modal */}
      <Modal
        open={Boolean(selectedReq)}
        onClose={() => setSelectedReq(null)}
        title={selectedReq ? `${selectedReq.requestId} · ${selectedReq.location}` : ''}
        subtitle={
          selectedReq
            ? `${selectedReq.disasterType} · ${formatNumber(selectedReq.affectedPeople)} affected · Created ${formatTimestamp(selectedReq.createdAt)}`
            : ''
        }
        maxWidth="max-w-3xl"
      >
        {selectedReq && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <PriorityBadge priority={selectedReq.priority} />
                <StatusBadge status={selectedReq.status} />
              </div>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => handleAnalyze(selectedReq)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Cpu className="w-4 h-4" aria-hidden="true" />
                <span>
                  {analyzing
                    ? 'Running 7 AI Agents...'
                    : selectedReq.aiPlan
                      ? 'Re-run AI Agents Analysis'
                      : 'Analyze with AI Agents'}
                </span>
              </button>
            </div>

            {selectedReq.notes && (
              <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/70 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                {selectedReq.notes}
              </p>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Food Packets</p>
                <p className="font-display text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatNumber(selectedReq.requestedSupplies?.foodPackets)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Drinking Water</p>
                <p className="font-display text-lg font-bold text-cyan-600 dark:text-cyan-300 tabular-nums">
                  {formatNumber(selectedReq.requestedSupplies?.waterBottles)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">First-Aid Kits</p>
                <p className="font-display text-lg font-bold text-orange-600 dark:text-orange-300 tabular-nums">
                  {formatNumber(selectedReq.requestedSupplies?.firstAidKits)}
                </p>
              </div>
            </div>

            {analysisError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-500/12 border border-red-500/40 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                <span>{analysisError}</span>
              </div>
            )}

            {selectedReq.aiPlan && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081020] border border-cyan-500/30 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Generated Swarm Delivery Plan ({selectedReq.aiPlan.planId})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Warehouse {selectedReq.aiPlan.warehouseId} · Vehicle {selectedReq.aiPlan.vehicleId} · ETA{' '}
                      {selectedReq.aiPlan.etaMinutes} min
                    </p>
                  </div>
                  <StatusBadge status={selectedReq.aiPlan.routeSafety || 'Unverified'} />
                </div>

                {selectedReq.aiPlan.routeSafety !== 'Verified' && (
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                    <span>
                      {selectedReq.aiPlan.routeNote ||
                        'Route safety is Unverified because live road-hazard sensor data is unavailable.'}
                    </span>
                  </div>
                )}

                {Array.isArray(selectedReq.aiPlan.agentSteps) && (
                  <div className="space-y-1.5">
                    {selectedReq.aiPlan.agentSteps.map((st) => (
                      <div
                        key={st.agentId}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-900 dark:text-white">{st.agentName}:</strong>{' '}
                          {st.summary}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Human Approval Gate */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  {selectedReq.aiPlan.approvedBy ? (
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        Approved by {selectedReq.aiPlan.approvedBy}
                        {selectedReq.aiPlan.deliveryId ? ` · Tracking ${selectedReq.aiPlan.deliveryId}` : ''}
                      </span>
                    </div>
                  ) : selectedReq.aiPlan.rejected ? (
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-red-500">
                      <XCircle className="w-4 h-4" />
                      <span>Plan rejected by administrator. Re-run analysis to generate a new proposal.</span>
                    </div>
                  ) : (
                    <>
                      <span className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                        Awaiting Administrator Dispatch Approval
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={approving}
                          onClick={() => handleDecision(false)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                        <button
                          type="button"
                          disabled={approving}
                          onClick={() => setConfirmApproveOpen(true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Approve Dispatch</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Mandatory Human Confirmation Modal before Dispatch (Section 11) */}
      <Modal
        open={confirmApproveOpen}
        onClose={() => setConfirmApproveOpen(false)}
        title="Confirm Human Dispatch Authorization"
        subtitle="Explicit administrator sign-off is required before releasing vehicles and reserving stock."
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmApproveOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={approving}
              onClick={() => handleDecision(true)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 cursor-pointer"
            >
              {approving ? 'Dispatching...' : 'Confirm & Release Dispatch'}
            </button>
          </>
        }
      >
        {selectedReq?.aiPlan && (
          <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
            <p>
              You are authorising dispatch for <strong>{selectedReq.requestId}</strong> to{' '}
              <strong>{selectedReq.location}</strong>.
            </p>
            <ul className="space-y-1.5 list-disc pl-4 font-mono">
              <li>Warehouse: {selectedReq.aiPlan.warehouseId}</li>
              <li>Assigned Vehicle: {selectedReq.aiPlan.vehicleId}</li>
              <li>ETA: {selectedReq.aiPlan.etaMinutes} minutes</li>
              <li>Route Safety Status: {selectedReq.aiPlan.routeSafety || 'Unverified'}</li>
            </ul>
            <p className="text-amber-700 dark:text-amber-300">
              Confirming will reserve supplies, transition the request to In Progress, and create a tracked delivery convoy.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

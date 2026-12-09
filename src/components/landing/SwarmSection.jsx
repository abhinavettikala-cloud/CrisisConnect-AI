import React, { useState } from 'react';
import {
  CloudRain,
  ShieldAlert,
  PackageSearch,
  Truck,
  Compass,
  Navigation,
  Cpu,
} from 'lucide-react';
import Modal from '../common/Modal';

export const LANDING_AGENTS = [
  {
    agentId: 'AGT-WEATHER',
    name: 'Weather Agent',
    role: 'Meteorological & Hazard Analysis',
    color: '#22D3EE',
    icon: CloudRain,
    description:
      'Monitors precipitation intensity, storm gusts, and visibility conditions along disaster zones and delivery corridors.',
    inputs: ['Regional weather telemetry', 'Emergency coordinates', 'Storm advisories'],
    outputs: ['Corridor weather risk score', 'Terrain & flood cautions', 'Timestamped source report'],
  },
  {
    agentId: 'AGT-EMERGENCY',
    name: 'Emergency Assessment Agent',
    role: 'Severity Scoring & Triage',
    color: '#EF4444',
    icon: ShieldAlert,
    description:
      'Evaluates incoming field requests, affected population counts, and disaster type to compute priority tiers and baseline kit needs.',
    inputs: ['Relief requests', 'Population impact', 'Incident classification'],
    outputs: ['Priority tier (Critical–Low)', 'Severity score (0–100)', 'Validated supply manifest'],
  },
  {
    agentId: 'AGT-SUPPLY',
    name: 'Supply Agent',
    role: 'Warehouse Stock Matching',
    color: '#3B82F6',
    icon: PackageSearch,
    description:
      'Scans all regional depots for available food packets, water bottles, medicines, first-aid kits, and equipment while protecting minimum thresholds.',
    inputs: ['Validated demand quantities', 'Warehouse stock tables', 'Safety threshold rules'],
    outputs: ['Optimal warehouse allocation', 'Stock reservation plan', 'Low-stock warnings'],
  },
  {
    agentId: 'AGT-VEHICLE',
    name: 'Vehicle Agent',
    role: 'Fleet Matching & Payload Sizing',
    color: '#FB923C',
    icon: Truck,
    description:
      'Matches terrain constraints, fuel levels, and cargo mass to select available amphibious trucks, medical vans, or aerial units.',
    inputs: ['Cargo weight & volume', 'Weather terrain notes', 'Fleet availability & fuel'],
    outputs: ['Assigned vehicle unit', 'Payload utilization %', 'Backup unit suggestion'],
  },
  {
    agentId: 'AGT-ROUTE',
    name: 'Route Optimization Agent',
    role: 'Safe Corridor Planning',
    color: '#10B981',
    icon: Compass,
    description:
      'Generates relief delivery waypoints and ETA estimates. Explicitly labels every route Verified or Unverified depending on verified hazard sensor availability.',
    inputs: ['Warehouse & zone coordinates', 'Weather risk zones', 'Verified road hazard feeds'],
    outputs: ['Waypoint polyline', 'Estimated travel time', 'Verified / Unverified safety status'],
  },
  {
    agentId: 'AGT-DELIVERY',
    name: 'Delivery Agent',
    role: 'Post-Approval Dispatch & Tracking',
    color: '#A855F7',
    icon: Navigation,
    description:
      'Engages strictly after human administrator approval to dispatch assigned convoys, monitor progress checkpoints, and log receipt confirmations.',
    inputs: ['Admin-approved dispatch order', 'Vehicle location stream', 'Checkpoint updates'],
    outputs: ['Live delivery progress', 'Audit status history', 'Arrival & delay alerts'],
  },
  {
    agentId: 'AGT-COORDINATOR',
    name: 'Coordinator Agent',
    role: 'Central Swarm Hub & Plan Synthesis',
    color: '#38BDF8',
    icon: Cpu,
    isCentral: true,
    description:
      'Central orchestrator connecting all six specialized agents into one coherent delivery proposal and enforcing mandatory human approval before any vehicle moves.',
    inputs: ['Outputs from all 6 agents', 'Agent health & fault signals'],
    outputs: ['Unified delivery plan', 'Human approval gate payload', 'Fault & missing-data reports'],
  },
];

export function SwarmSection({ highlightedAgentId, onHoverAgent }) {
  const [selectedAgent, setSelectedAgent] = useState(null);

  return (
    <section
      id="agents"
      data-scene-section="swarm"
      className="relative py-24 sm:py-32 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-mono text-cyan-400 mb-3">Meet the Swarm</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Seven Specialised AI Agents Connected Through One Coordinator
          </h2>
          <p className="mt-4 text-base text-slate-300 leading-relaxed">
            Hover any card to highlight its matching orb in the 3D swarm ring. Click any agent to inspect its exact inputs, outputs, and responsibilities.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {LANDING_AGENTS.map((agent) => {
            const Icon = agent.icon;
            const isHighlighted = highlightedAgentId === agent.agentId;
            return (
              <button
                key={agent.agentId}
                type="button"
                onMouseEnter={() => onHoverAgent?.(agent.agentId)}
                onMouseLeave={() => onHoverAgent?.(null)}
                onFocus={() => onHoverAgent?.(agent.agentId)}
                onBlur={() => onHoverAgent?.(null)}
                onClick={() => setSelectedAgent(agent)}
                className={`landing-card rounded-xl p-5 text-left cursor-pointer ${
                  agent.isCentral ? 'sm:col-span-2 lg:col-span-3' : ''
                } ${isHighlighted ? 'border-cyan-400/70 ring-1 ring-cyan-400/40' : ''}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center border"
                      style={{
                        backgroundColor: `${agent.color}18`,
                        borderColor: `${agent.color}44`,
                        color: agent.color,
                      }}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-semibold text-white">
                        {agent.name}
                      </h3>
                      <p className="text-xs text-slate-400">{agent.role}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                    {agent.isCentral ? 'Central Hub' : 'Inspect →'}
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">{agent.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      <Modal
        open={Boolean(selectedAgent)}
        onClose={() => setSelectedAgent(null)}
        title={selectedAgent?.name || ''}
        subtitle={selectedAgent ? `${selectedAgent.agentId} · ${selectedAgent.role}` : ''}
      >
        {selectedAgent && (
          <div className="space-y-5">
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {selectedAgent.description}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                  Agent Inputs
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {selectedAgent.inputs.map((inp) => (
                    <li key={inp}>{inp}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                  Agent Outputs
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {selectedAgent.outputs.map((out) => (
                    <li key={out}>{out}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

export default SwarmSection;

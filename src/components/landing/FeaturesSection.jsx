import React from 'react';
import {
  Network,
  Map,
  Boxes,
  ShieldAlert,
  Activity,
  UserCheck,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Network,
    title: 'Multi-Agent Collaboration',
    description:
      'Seven specialized agents evaluate weather, triage, stock, fleet, and corridors in parallel and synthesize one clear proposal.',
  },
  {
    icon: Map,
    title: 'Live 2D & 3D Disaster Map',
    description:
      'Toggle between Leaflet OpenStreetMap tactical views and a 3D holographic globe displaying emergencies, camps, warehouses, and convoys.',
  },
  {
    icon: Boxes,
    title: 'Intelligent Resource Allocation',
    description:
      'Tracks available, reserved, and distributed stock across regional hubs with automatic low-stock threshold alerts.',
  },
  {
    icon: ShieldAlert,
    title: 'Honest Safe Route Planning',
    description:
      'Every proposed route is transparently marked Verified only when real road-hazard telemetry exists, and Unverified otherwise.',
  },
  {
    icon: Activity,
    title: 'Real-Time Agent Monitoring',
    description:
      'Inspect live execution logs, decision timelines, and interactive 3D agent health. Failed agents are surfaced honestly—never masked.',
  },
  {
    icon: UserCheck,
    title: 'Human-in-the-Loop Approval',
    description:
      'Every dispatch passes through an explicit confirmation modal so commanders retain full operational authority.',
  },
];

const TECH_STACK = [
  'React + Vite',
  'Three.js / R3F',
  'GSAP ScrollTrigger',
  'Tailwind CSS',
  'Leaflet + OpenStreetMap',
  'Recharts',
  'Socket.IO',
  'Axios REST Layer',
];

export function FeaturesSection() {
  return (
    <section
      id="tech"
      data-scene-section="features"
      className="relative py-24 sm:py-32 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-16">
        <div>
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono text-cyan-400 mb-3">Platform Capabilities</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Built for Transparent, High-Stakes Emergency Operations
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="landing-card rounded-xl p-6">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/12 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">{feat.title}</h3>
                  <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Technology row */}
        <div className="landing-card rounded-xl p-6 sm:p-8">
          <p className="text-xs font-mono text-slate-400 mb-4">Technology Architecture</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {TECH_STACK.map((tech) => (
              <div
                key={tech}
                className="px-4 py-3 rounded-lg bg-[#070B14]/85 border border-slate-800 text-xs font-medium text-slate-200 text-center"
              >
                {tech}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;

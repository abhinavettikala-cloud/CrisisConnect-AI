import React from 'react';
import { Sun, Moon, Cpu, Database, Monitor } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWebGL } from '../hooks/useWebGL';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { API_URL, SOCKET_URL } from '../services/api';
import GlassCard from '../components/common/GlassCard';

export default function Settings() {
  const { theme, setTheme, quality3D, setQuality3D, mockMode, updateDataMode } = useAuth();
  const webgl = useWebGL();
  const reducedMotion = useReducedMotion();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Configure appearance, 3D rendering quality, and Mock vs. Live backend data mode.
        </p>
      </div>

      {/* Theme Options */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Monitor className="w-4 h-4 text-cyan-500" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Interface Theme
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'border-cyan-500 bg-cyan-500/10'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Moon className="w-4 h-4 text-cyan-400" />
              <span>Command Dark (Default)</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Deep navy obsidian palette (#070B14) optimized for low-light disaster operations centers.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              theme === 'light'
                ? 'border-cyan-500 bg-cyan-500/10'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>Daylight Operational</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              High-contrast light surface palette for bright field offices and daylight tablets.
            </p>
          </button>
        </div>
      </GlassCard>

      {/* 3D Quality */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Cpu className="w-4 h-4 text-cyan-500" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            3D Graphics Quality
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Controls the holographic globe, 3D live map, and interactive agent network. Automatically respects reduced-motion and WebGL availability.
        </p>

        <div className="grid grid-cols-3 gap-3">
          {[
            { id: 'high', label: 'High', desc: 'Full point cloud & subtle bloom (GPU)' },
            { id: 'low', label: 'Low', desc: 'Reduced geometry, bloom disabled' },
            { id: 'off', label: 'Off (2D)', desc: 'Static fallback on all 3D surfaces' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setQuality3D(opt.id)}
              className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                quality3D === opt.id
                  ? 'border-cyan-500 bg-cyan-500/10'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{opt.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{opt.desc}</p>
            </button>
          ))}
        </div>

        <div className="pt-2 text-xs font-mono text-slate-500 dark:text-slate-400 flex flex-wrap gap-4">
          <span>WebGL: {webgl.supported ? 'Supported' : 'Unavailable'}</span>
          <span>Renderer: {webgl.isSoftwareGl ? 'Software GL' : 'Hardware GPU'}</span>
          <span>Reduced Motion: {reducedMotion ? 'Enabled' : 'Standard'}</span>
        </div>
      </GlassCard>

      {/* Data Mode & Backend Contract */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="w-4 h-4 text-cyan-500" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Data Mode &amp; Backend Contract
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateDataMode(true)}
            className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
              mockMode
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
            }`}
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Mock Mode (Demo Data)
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              In-memory simulated datasets with visible Demo data badges and timed socket events.
            </p>
          </button>

          <button
            type="button"
            onClick={() => updateDataMode(false)}
            className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
              !mockMode
                ? 'border-emerald-500 bg-emerald-500/10'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
            }`}
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Live Mode (MongoDB REST API)
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sends all CRUD, agent workflows, and Socket.IO traffic directly to the configured backend server.
            </p>
          </button>
        </div>

        <div className="p-4 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800 space-y-2 text-xs font-mono">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-slate-500">VITE_API_URL</span>
            <span className="text-slate-900 dark:text-cyan-300">{API_URL}</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-slate-500">VITE_SOCKET_URL</span>
            <span className="text-slate-900 dark:text-cyan-300">{SOCKET_URL}</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-slate-500">Active Mode</span>
            <span className="text-slate-900 dark:text-amber-300">
              {mockMode ? 'Mock (VITE_USE_MOCK=true)' : 'Live REST + Socket.IO'}
            </span>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

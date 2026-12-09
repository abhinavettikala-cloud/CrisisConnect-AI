import React from 'react';
import { ShieldAlert } from 'lucide-react';

export function LoadingScreen({ message = 'Initializing Emergency Response Swarm...' }) {
  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center bg-[#070B14] text-slate-100 px-6"
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0D1424] border border-cyan-500/30 shadow-lg shadow-cyan-500/10">
        <ShieldAlert className="w-8 h-8 text-cyan-400" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-display text-lg font-semibold tracking-tight text-white">
        Emergency Response Swarm
      </h1>
      <p className="mt-1.5 text-sm text-slate-400">{message}</p>
      <div className="mt-6 w-48 h-1 rounded-full bg-slate-800 overflow-hidden">
        <div className="h-full w-1/2 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full animate-[shimmer_1.2s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}

export default LoadingScreen;

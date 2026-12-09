import React from 'react';
import GlassCard from './GlassCard';

const ACCENT_MAP = {
  blue: 'text-blue-500 dark:text-blue-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  red: 'text-red-500 dark:text-red-400',
  orange: 'text-orange-500 dark:text-orange-400',
  green: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-500 dark:text-amber-400',
};

export function StatCard({ label, value, subtext, icon: Icon, accent = 'cyan', onClick }) {
  return (
    <GlassCard
      hover={Boolean(onClick)}
      onClick={onClick}
      className={`p-5 ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`p-2 rounded-lg bg-slate-100 dark:bg-slate-800/70 shrink-0 ${ACCENT_MAP[accent] || ACCENT_MAP.cyan}`}>
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        )}
      </div>
      {subtext && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 truncate">{subtext}</p>
      )}
    </GlassCard>
  );
}

export default StatCard;

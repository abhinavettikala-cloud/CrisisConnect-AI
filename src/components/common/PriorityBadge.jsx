import React from 'react';
import { AlertOctagon, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';

const PRIORITY_STYLES = {
  Critical: {
    classes: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/30',
    Icon: AlertOctagon,
  },
  High: {
    classes: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/30',
    Icon: AlertTriangle,
  },
  Medium: {
    classes: 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/30',
    Icon: Info,
  },
  Low: {
    classes: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    Icon: CheckCircle2,
  },
};

export function PriorityBadge({ priority = 'Medium' }) {
  const cfg = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${cfg.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{priority}</span>
    </span>
  );
}

export default PriorityBadge;

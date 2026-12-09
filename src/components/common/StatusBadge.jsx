import React from 'react';

const STATUS_MAP = {
  Active: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/25',
  Pending: 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/25',
  'Pending Approval': 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/25',
  'In Progress': 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/25',
  'In Transit': 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
  'On the Way': 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
  Approved: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/25',
  Assigned: 'text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 border-indigo-500/25',
  Completed: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  Delivered: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  Operational: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  Available: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  Online: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  Verified: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  Unverified: 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/25',
  'Low Stock': 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/25',
  Maintenance: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/25',
  Delayed: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/25',
  Failed: 'text-red-600 dark:text-red-400 bg-red-500/15 border-red-500/40',
  Offline: 'text-slate-600 dark:text-slate-400 bg-slate-500/10 border-slate-500/25',
};

export function StatusBadge({ status = 'Unknown' }) {
  const classes = STATUS_MAP[status] || 'text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/25';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${classes}`}
    >
      {status}
    </span>
  );
}

export default StatusBadge;

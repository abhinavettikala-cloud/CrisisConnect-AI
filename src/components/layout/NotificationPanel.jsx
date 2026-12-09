import React from 'react';
import { X, CheckCheck } from 'lucide-react';
import PriorityBadge from '../common/PriorityBadge';
import { formatTimestamp } from '../../utils/formatters';

export function NotificationPanel({ open, onClose, alerts = [], onMarkRead, isMock }) {
  if (!open) return null;

  return (
    <div
      className="absolute right-0 top-14 w-96 max-w-[92vw] max-h-[75vh] flex flex-col rounded-xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 shadow-2xl z-50 overflow-hidden"
      role="region"
      aria-label="Notifications panel"
    >
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Operational Alerts
          </h3>
          {isMock && (
            <span className="text-[10px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded">
              Demo data
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notifications"
          className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 flex-1">
        {alerts.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No active operational alerts.
          </div>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.alertId}
              className={`p-4 space-y-1.5 transition-colors ${
                alert.read
                  ? 'opacity-75 bg-transparent'
                  : 'bg-cyan-500/[0.04] dark:bg-cyan-500/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <PriorityBadge priority={alert.severity} />
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {formatTimestamp(alert.timestamp)}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {alert.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {alert.message}
              </p>
              {!alert.read && (
                <button
                  type="button"
                  onClick={() => onMarkRead?.(alert.alertId)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-600 dark:text-cyan-400 hover:underline pt-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark acknowledged</span>
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default NotificationPanel;

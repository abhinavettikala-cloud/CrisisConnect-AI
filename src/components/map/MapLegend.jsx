import React from 'react';

const LEGEND_ITEMS = [
  { color: '#EF4444', label: 'Disaster Zones' },
  { color: '#F97316', label: 'Emergency Requests' },
  { color: '#3B82F6', label: 'Warehouses' },
  { color: '#10B981', label: 'Relief Camps' },
  { color: '#22C55E', label: 'Available Vehicles' },
  { color: '#22D3EE', label: 'Active Delivery Vehicles' },
];

export function MapLegend() {
  return (
    <div className="glass-surface rounded-xl p-4 space-y-3">
      <h3 className="text-xs font-semibold text-slate-900 dark:text-white">Map Legend</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {LEGEND_ITEMS.map((item) => (
          <div key={item.label} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <span
              className="w-3 h-3 rounded-full shrink-0 border border-white/40"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span className="truncate">{item.label}</span>
          </div>
        ))}
      </div>
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-5 h-0.5 bg-emerald-500 inline-block" aria-hidden="true" />
          Verified Route
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-5 h-0.5 border-t-2 border-dashed border-amber-400 inline-block" aria-hidden="true" />
          Unverified Route (no live road hazard feed)
        </span>
      </div>
    </div>
  );
}

export default MapLegend;

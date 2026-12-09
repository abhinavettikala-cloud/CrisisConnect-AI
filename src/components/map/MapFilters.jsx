import React from 'react';

const LAYER_OPTIONS = [
  { key: 'emergencies', label: 'Disasters' },
  { key: 'requests', label: 'Requests' },
  { key: 'warehouses', label: 'Warehouses' },
  { key: 'camps', label: 'Relief Camps' },
  { key: 'availableVehicles', label: 'Available Vehicles' },
  { key: 'activeVehicles', label: 'Active Deliveries' },
  { key: 'routes', label: 'Routes' },
];

export function MapFilters({ layers, onToggleLayer, priorityFilter, onPriorityChange }) {
  return (
    <div className="glass-surface rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {LAYER_OPTIONS.map((opt) => {
          const active = Boolean(layers[opt.key]);
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onToggleLayer(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="map-priority-filter" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          Priority:
        </label>
        <select
          id="map-priority-filter"
          value={priorityFilter}
          onChange={(e) => onPriorityChange(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
        >
          <option value="All">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>
    </div>
  );
}

export default MapFilters;

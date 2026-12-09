import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  AlertOctagon,
  Package,
  Warehouse,
  Truck,
  Cpu,
  Navigation,
  BarChart3,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';

export const SIDEBAR_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/map', label: 'Live Disaster Map', icon: Map },
  { to: '/app/emergencies', label: 'Emergency Requests', icon: AlertOctagon },
  { to: '/app/supplies', label: 'Supply Management', icon: Package },
  { to: '/app/warehouses', label: 'Warehouse Management', icon: Warehouse },
  { to: '/app/fleet', label: 'Fleet Management', icon: Truck },
  { to: '/app/agents', label: 'AI Agent Command Center', icon: Cpu },
  { to: '/app/deliveries', label: 'Delivery Tracking', icon: Navigation },
  { to: '/app/reports', label: 'Reports and Analytics', icon: BarChart3 },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const navContent = (
    <div className="h-full flex flex-col bg-white dark:bg-[#0A101E] border-r border-slate-200 dark:border-slate-800/90">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
            Response Swarm
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Command center navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/50 border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800/90 text-[11px] text-slate-500 dark:text-slate-400">
        Human-in-the-loop dispatch protocol active
      </div>
    </div>
  );

  return (
    <>
      {/* Fixed desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">{navContent}</aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</aside>
        </div>
      )}
    </>
  );
}

export default Sidebar;

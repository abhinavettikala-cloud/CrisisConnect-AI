import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  LogOut,
  Globe,
  UserCircle,
  ChevronDown,
  Radio,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import NotificationPanel from './NotificationPanel';

export function Navbar({
  onOpenMobileSidebar,
  searchQuery,
  onSearchChange,
  alerts = [],
  onMarkAlertRead,
}) {
  const navigate = useNavigate();
  const { user, logout, mockMode } = useAuth();
  const { connected, mode } = useSocket();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = alerts.filter((a) => !a.read).length;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const q = searchQuery.trim().toLowerCase();
    if (q.includes('veh') || q.includes('truck') || q.includes('fleet')) {
      navigate('/app/fleet');
    } else if (q.includes('wh-') || q.includes('warehouse')) {
      navigate('/app/warehouses');
    } else if (q.includes('sup') || q.includes('food') || q.includes('water')) {
      navigate('/app/supplies');
    } else if (q.includes('del')) {
      navigate('/app/deliveries');
    } else if (q.includes('agent') || q.includes('agt')) {
      navigate('/app/agents');
    } else {
      navigate('/app/emergencies');
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#0A101E]/95 border-b border-slate-200 dark:border-slate-800/90 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation sidebar"
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global search */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search IDs, emergencies, supplies, vehicles..."
            aria-label="Global command center search"
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </form>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0 relative">
        {/* System status indicator */}
        <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B14] text-xs">
          <Radio
            className={`w-3.5 h-3.5 ${connected ? 'text-emerald-500' : 'text-amber-500'}`}
            aria-hidden="true"
          />
          <span className="font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
            {mockMode ? 'Demo Mode' : connected ? mode : 'Offline'}
          </span>
        </div>

        {/* Link back to landing page */}
        <Link
          to="/"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          <span>3D Landing</span>
        </Link>

        {/* Notifications bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((p) => !p);
              setProfileOpen(false);
            }}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <NotificationPanel
            open={notifOpen}
            onClose={() => setNotifOpen(false)}
            alerts={alerts}
            onMarkRead={onMarkAlertRead}
            isMock={mockMode}
          />
        </div>

        {/* Admin profile menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((p) => !p);
              setNotifOpen(false);
            }}
            aria-label="Open operator profile menu"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <UserCircle className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[130px] truncate">
              {user?.name || 'Ops Admin'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 w-56 rounded-xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 shadow-xl py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {user?.name || 'Ops Admin'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user?.email || 'ops.admin@responseswarm.org'}
                </p>
              </div>
              <Link
                to="/app/settings"
                onClick={() => setProfileOpen(false)}
                className="block px-4 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                System Settings
              </Link>
              <Link
                to="/"
                onClick={() => setProfileOpen(false)}
                className="block px-4 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Return to Landing Page
              </Link>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full text-left px-4 py-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;

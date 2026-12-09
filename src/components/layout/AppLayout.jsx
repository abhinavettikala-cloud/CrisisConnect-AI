import React, { useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import dashboardService from '../../services/dashboardService';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { useAuth } from '../../context/AuthContext';

export function AppLayout() {
  const { mockMode } = useAuth();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [alerts, setAlerts] = useState([]);

  const loadAlerts = useCallback(async () => {
    const res = await dashboardService.getAlerts();
    if (res.success && Array.isArray(res.data)) {
      setAlerts(res.data);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts, mockMode]);

  useSocketEvent('newAlert', (alert) => {
    if (!alert) return;
    setAlerts((prev) => [alert, ...prev.filter((a) => a.alertId !== alert.alertId)]);
  });

  const handleMarkAlertRead = async (alertId) => {
    const res = await dashboardService.markAlertRead(alertId);
    if (res.success && Array.isArray(res.data)) {
      setAlerts(res.data);
    } else {
      setAlerts((prev) => prev.map((a) => (a.alertId === alertId ? { ...a, read: true } : a)));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Navbar
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          alerts={alerts}
          onMarkAlertRead={handleMarkAlertRead}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet context={{ globalSearch: searchQuery, refreshAlerts: loadAlerts }} />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;

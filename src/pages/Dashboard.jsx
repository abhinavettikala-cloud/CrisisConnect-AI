import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  BellRing,
  Truck,
  Package,
  ClipboardList,
  Navigation,
  RefreshCw,
  AlertCircle,
  Cpu,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import dashboardService from '../services/dashboardService';
import emergencyService from '../services/emergencyService';
import warehouseService from '../services/warehouseService';
import deliveryService from '../services/deliveryService';
import agentService from '../services/agentService';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSocketEvent } from '../hooks/useSocketEvent';
import StatCard from '../components/common/StatCard';
import GlassCard from '../components/common/GlassCard';
import PriorityBadge from '../components/common/PriorityBadge';
import StatusBadge from '../components/common/StatusBadge';
import WeatherCard from '../components/dashboard/WeatherCard';
import RecommendationsCard from '../components/dashboard/RecommendationsCard';
import { formatNumber, formatTimestamp } from '../utils/formatters';

const MiniGlobe = lazy(() => import('../components/three/MiniGlobe'));

export default function Dashboard() {
  const navigate = useNavigate();
  const { mockMode, quality3D } = useAuth();
  const reducedMotion = useReducedMotion();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState({ recentRequests: [], recentDeliveries: [] });
  const [agents, setAgents] = useState([]);
  const [globeMarkers, setGlobeMarkers] = useState([]);
  const [globeArcs, setGlobeArcs] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, actRes, agRes, emgRes, whRes, delRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getActivities(),
        agentService.getStatus(),
        emergencyService.getAll(),
        warehouseService.getAll(),
        deliveryService.getAll(),
      ]);

      if (!statsRes.success) {
        setError(statsRes.error || 'Failed to load dashboard telemetry.');
        return;
      }

      setStats(statsRes.data);
      if (actRes.success && actRes.data) setActivities(actRes.data);
      if (agRes.success && Array.isArray(agRes.data)) setAgents(agRes.data);

      const markers = [];
      if (emgRes.success && Array.isArray(emgRes.data)) {
        emgRes.data.forEach((e) => {
          if (e.location) {
            markers.push({ lat: e.location.lat, lng: e.location.lng, type: 'disaster', label: e.title });
          }
        });
      }
      if (whRes.success && Array.isArray(whRes.data)) {
        whRes.data.forEach((w) => {
          if (w.location) {
            markers.push({ lat: w.location.lat, lng: w.location.lng, type: 'warehouse', label: w.name });
          }
        });
      }
      setGlobeMarkers(markers);

      if (delRes.success && Array.isArray(delRes.data)) {
        setGlobeArcs(
          delRes.data
            .filter((d) => d.origin && d.destination)
            .map((d) => ({
              fromLat: d.origin.lat,
              fromLng: d.origin.lng,
              toLat: d.destination.lat,
              toLng: d.destination.lng,
              color: d.deliveryStatus === 'Delivered' ? '#10B981' : '#22D3EE',
            }))
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, mockMode]);

  useSocketEvent('weatherRiskUpdated', (payload) => {
    if (!payload) return;
    setStats((prev) =>
      prev
        ? {
            ...prev,
            weather: {
              ...prev.weather,
              rainfallMmHr: payload.rainfallMmHr ?? prev.weather.rainfallMmHr,
              windKmh: payload.windKmh ?? prev.weather.windKmh,
              fetchedAt: payload.fetchedAt ?? prev.weather.fetchedAt,
            },
          }
        : prev
    );
  });

  useSocketEvent('agentStatusUpdated', (payload) => {
    if (!payload?.agentId) return;
    setAgents((prev) =>
      prev.map((a) =>
        a.agentId === payload.agentId
          ? { ...a, status: payload.status || a.status, lastExecutionTime: payload.lastExecutionTime || a.lastExecutionTime }
          : a
      )
    );
  });

  useSocketEvent('deliveryApproved', loadData);
  useSocketEvent('emergencyCreated', loadData);

  if (loading && !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-xl bg-slate-200 dark:bg-slate-800/60" />
          <div className="h-80 rounded-xl bg-slate-200 dark:bg-slate-800/60" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <GlassCard className="p-8 text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
        <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Unable to load dashboard data
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </GlassCard>
    );
  }

  const kpis = stats?.kpis || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Command Center Dashboard
            </h1>
            {mockMode && (
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                Demo data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time overview of active disasters, supply reserves, fleet readiness, and AI agent coordination.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* 6 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Active Emergencies"
          value={formatNumber(kpis.activeEmergencies)}
          subtext="Across active regions"
          icon={AlertOctagon}
          accent="red"
          onClick={() => navigate('/app/emergencies')}
        />
        <StatCard
          label="Critical Alerts"
          value={formatNumber(kpis.criticalAlerts)}
          subtext="Immediate attention"
          icon={BellRing}
          accent="orange"
          onClick={() => navigate('/app/emergencies')}
        />
        <StatCard
          label="Available Vehicles"
          value={formatNumber(kpis.availableVehicles)}
          subtext="Ready for dispatch"
          icon={Truck}
          accent="green"
          onClick={() => navigate('/app/fleet')}
        />
        <StatCard
          label="Total Relief Supplies"
          value={formatNumber(kpis.totalReliefSupplies)}
          subtext="Available units"
          icon={Package}
          accent="blue"
          onClick={() => navigate('/app/supplies')}
        />
        <StatCard
          label="Pending Requests"
          value={formatNumber(kpis.pendingRequests)}
          subtext="Awaiting AI / Admin"
          icon={ClipboardList}
          accent="amber"
          onClick={() => navigate('/app/emergencies')}
        />
        <StatCard
          label="Active Deliveries"
          value={formatNumber(kpis.activeDeliveries)}
          subtext="Approved / In Transit"
          icon={Navigation}
          accent="cyan"
          onClick={() => navigate('/app/deliveries')}
        />
      </div>

      {/* Charts + Mini 3D Globe */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-4 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Global Incident Globe
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active disaster zones &amp; supply arcs
              </p>
            </div>
            <Link
              to="/app/map"
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
            >
              Open Map →
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="h-64 rounded-xl bg-slate-900/60 flex items-center justify-center text-xs text-slate-400">
                Loading 3D globe...
              </div>
            }
          >
            <MiniGlobe
              markers={globeMarkers}
              arcs={globeArcs}
              heightClass="h-64"
              quality={quality3D}
              reducedMotion={reducedMotion}
            />
          </Suspense>
        </GlassCard>

        <GlassCard className="lg:col-span-4 p-5">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Emergency Distribution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Incidents grouped by disaster classification
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.emergencyDistribution || []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="type" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Emergencies" fill="#3B82F6" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-4 p-5">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Supply Inventory Overview
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Available vs. reserved quantities across depots
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.supplyInventory || []} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="category" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="available" name="Available" fill="#22D3EE" radius={[4, 4, 0, 0]} />
                <Bar dataKey="reserved" name="Reserved" fill="#FB923C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Weather + Recommendations + Agent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4">
          <WeatherCard weather={stats?.weather} />
        </div>
        <div className="lg:col-span-4">
          <RecommendationsCard recommendations={stats?.recommendations || []} />
        </div>
        <GlassCard className="lg:col-span-4 p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-500" aria-hidden="true" />
              <span>AI Agent Activity</span>
            </h2>
            <Link
              to="/app/agents"
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              Command Center →
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {agents.map((ag) => (
              <div key={ag.agentId} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {ag.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {ag.currentTask}
                  </p>
                </div>
                <StatusBadge status={ag.status} />
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Recent Emergency Requests & Recent Delivery Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Recent Emergency Requests
            </h2>
            <Link
              to="/app/emergencies"
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {(activities.recentRequests || []).map((req) => (
              <div key={req.requestId} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                      {req.requestId}
                    </span>
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {req.location}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {req.disasterType} · {formatNumber(req.affectedPeople)} people · {formatTimestamp(req.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <PriorityBadge priority={req.priority} />
                  <StatusBadge status={req.status} />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Recent Delivery Activity
            </h2>
            <Link
              to="/app/deliveries"
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              Track Convoys →
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {(activities.recentDeliveries || []).map((del) => (
              <div key={del.deliveryId} className="py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 mr-2">
                      {del.deliveryId}
                    </span>
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {del.destination?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={del.routeSafety || 'Unverified'} />
                    <StatusBadge status={del.deliveryStatus} />
                  </div>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="font-mono">{del.vehicleId}</span>
                  <span>ETA: {del.etaMinutes} min</span>
                  <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-cyan-500 rounded-full transition-all"
                      style={{ width: `${del.progressPercent || 0}%` }}
                    />
                  </div>
                  <span className="font-mono">{del.progressPercent || 0}%</span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

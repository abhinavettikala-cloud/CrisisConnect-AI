import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import emergencyService from '../services/emergencyService';
import supplyService from '../services/supplyService';
import deliveryService from '../services/deliveryService';
import vehicleService from '../services/vehicleService';
import warehouseService from '../services/warehouseService';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/common/GlassCard';
import StatCard from '../components/common/StatCard';
import { CheckCircle2, Truck, Clock, Package } from 'lucide-react';
import { formatNumber } from '../utils/formatters';

const PIE_COLORS = ['#EF4444', '#F97316', '#22D3EE', '#3B82F6', '#A855F7', '#10B981'];

const RESPONSE_TIME_TREND = [
  { day: 'Dec 03', avgMinutes: 46 },
  { day: 'Dec 04', avgMinutes: 41 },
  { day: 'Dec 05', avgMinutes: 38 },
  { day: 'Dec 06', avgMinutes: 35 },
  { day: 'Dec 07', avgMinutes: 32 },
  { day: 'Dec 08', avgMinutes: 29 },
  { day: 'Dec 09', avgMinutes: 26 },
];

export default function Reports() {
  const { mockMode } = useAuth();
  const [data, setData] = useState({
    emergencies: [],
    supplies: [],
    deliveries: [],
    vehicles: [],
    warehouses: [],
  });
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [emg, sup, del, veh, wh] = await Promise.all([
        emergencyService.getAll(),
        supplyService.getAll(),
        deliveryService.getAll(),
        vehicleService.getAll(),
        warehouseService.getAll(),
      ]);
      setData({
        emergencies: emg.success ? emg.data || [] : [],
        supplies: sup.success ? sup.data || [] : [],
        deliveries: del.success ? del.data || [] : [],
        vehicles: veh.success ? veh.data || [] : [],
        warehouses: wh.success ? wh.data || [] : [],
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, mockMode]);

  const metrics = useMemo(() => {
    const totalDistributed = data.supplies.reduce((acc, s) => acc + (s.distributedQuantity || 0), 0);
    const completedDeliveries = data.deliveries.filter((d) => d.deliveryStatus === 'Delivered').length;
    const completionRate =
      data.deliveries.length > 0 ? Math.round((completedDeliveries / data.deliveries.length) * 100) : 0;
    const activeVehicles = data.vehicles.filter(
      (v) => v.status === 'On the Way' || v.status === 'Assigned'
    ).length;
    const vehicleUtilization =
      data.vehicles.length > 0 ? Math.round((activeVehicles / data.vehicles.length) * 100) : 0;

    const byTypeMap = {};
    data.emergencies.forEach((e) => {
      byTypeMap[e.disasterType] = (byTypeMap[e.disasterType] || 0) + 1;
    });
    const emergenciesByType = Object.entries(byTypeMap).map(([name, value]) => ({ name, value }));

    const supMap = {};
    data.supplies.forEach((s) => {
      supMap[s.category] = (supMap[s.category] || 0) + (s.distributedQuantity || 0);
    });
    const suppliesDistributed = Object.entries(supMap).map(([category, distributed]) => ({
      category,
      distributed,
    }));

    const warehouseLevels = data.warehouses.map((w) => ({
      name: w.warehouseId,
      stock: w.currentStock,
      capacity: w.capacity,
    }));

    return {
      totalDistributed,
      completionRate,
      vehicleUtilization,
      emergenciesByType,
      suppliesDistributed,
      warehouseLevels,
    };
  }, [data]);

  const tooltipStyle = {
    backgroundColor: '#0D1424',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: '8px',
    color: '#F1F5F9',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Reports and Analytics
          </h1>
          {mockMode && (
            <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
              Demo data
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Operational metrics across disaster types, supply throughput, delivery completion, fleet utilization, and depot reserves.
        </p>
      </div>

      {loading ? (
        <div className="h-80 rounded-xl bg-slate-200 dark:bg-slate-800/60 animate-pulse" />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Supplies Distributed"
              value={formatNumber(metrics.totalDistributed)}
              subtext="Cumulative relief units"
              icon={Package}
              accent="cyan"
            />
            <StatCard
              label="Delivery Completion Rate"
              value={`${metrics.completionRate}%`}
              subtext={`${data.deliveries.length} tracked convoys`}
              icon={CheckCircle2}
              accent="green"
            />
            <StatCard
              label="Active Fleet Utilization"
              value={`${metrics.vehicleUtilization}%`}
              subtext={`${data.vehicles.length} fleet units`}
              icon={Truck}
              accent="blue"
            />
            <StatCard
              label="Median Swarm Dispatch Time"
              value="26 min"
              subtext="Request to approved launch"
              icon={Clock}
              accent="orange"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GlassCard className="p-5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Emergencies by Disaster Type
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.emergenciesByType}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label
                    >
                      {metrics.emergenciesByType.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Supplies Distributed by Category
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.suppliesDistributed} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="category" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="distributed" name="Distributed Units" fill="#22D3EE" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Average Response Time Trend (Minutes)
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={RESPONSE_TIME_TREND} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="day" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="avgMinutes"
                      name="Avg Response (min)"
                      stroke="#10B981"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Warehouse Stock vs. Capacity
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.warehouseLevels} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="stock" name="Current Stock" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="capacity" name="Max Capacity" fill="#475569" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}

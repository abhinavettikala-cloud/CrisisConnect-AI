import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Globe, Map as MapIcon, RefreshCw } from 'lucide-react';
import emergencyService from '../services/emergencyService';
import requestService from '../services/requestService';
import warehouseService from '../services/warehouseService';
import vehicleService from '../services/vehicleService';
import deliveryService from '../services/deliveryService';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSocketEvent } from '../hooks/useSocketEvent';
import MapView from '../components/map/MapView';
import MapFilters from '../components/map/MapFilters';
import MapLegend from '../components/map/MapLegend';

const MiniGlobe = lazy(() => import('../components/three/MiniGlobe'));

export default function LiveMap() {
  const { mockMode, quality3D } = useAuth();
  const reducedMotion = useReducedMotion();

  const [viewMode, setViewMode] = useState('2d');
  const [loading, setLoading] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [layers, setLayers] = useState({
    emergencies: true,
    requests: true,
    warehouses: true,
    camps: true,
    availableVehicles: true,
    activeVehicles: true,
    routes: true,
  });

  const [data, setData] = useState({
    emergencies: [],
    requests: [],
    warehouses: [],
    camps: [],
    vehicles: [],
    deliveries: [],
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [emg, req, wh, camps, veh, del] = await Promise.all([
        emergencyService.getAll(),
        requestService.getAll(),
        warehouseService.getAll(),
        emergencyService.getReliefCamps(),
        vehicleService.getAll(),
        deliveryService.getAll(),
      ]);
      setData({
        emergencies: emg.success ? emg.data || [] : [],
        requests: req.success ? req.data || [] : [],
        warehouses: wh.success ? wh.data || [] : [],
        camps: camps.success && Array.isArray(camps.data) ? camps.data : [],
        vehicles: veh.success ? veh.data || [] : [],
        deliveries: del.success ? del.data || [] : [],
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, mockMode]);

  useSocketEvent('vehicleLocationUpdated', (payload) => {
    if (!payload?.vehicleId) return;
    setData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.vehicleId === payload.vehicleId && payload.location
          ? { ...v, location: { ...v.location, ...payload.location } }
          : v
      ),
    }));
  });

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredEmergencies = useMemo(
    () =>
      priorityFilter === 'All'
        ? data.emergencies
        : data.emergencies.filter((e) => e.priority === priorityFilter),
    [data.emergencies, priorityFilter]
  );

  const filteredRequests = useMemo(
    () =>
      priorityFilter === 'All'
        ? data.requests
        : data.requests.filter((r) => r.priority === priorityFilter),
    [data.requests, priorityFilter]
  );

  const globeMarkers = useMemo(() => {
    const out = [];
    if (layers.emergencies) {
      filteredEmergencies.forEach((e) =>
        out.push({ lat: e.location.lat, lng: e.location.lng, type: 'disaster', label: e.title })
      );
    }
    if (layers.warehouses) {
      data.warehouses.forEach((w) =>
        out.push({ lat: w.location.lat, lng: w.location.lng, type: 'warehouse', label: w.name })
      );
    }
    if (layers.activeVehicles || layers.availableVehicles) {
      data.vehicles.forEach((v) => {
        if (v.location) out.push({ lat: v.location.lat, lng: v.location.lng, type: 'vehicle', label: v.name });
      });
    }
    return out;
  }, [filteredEmergencies, data.warehouses, data.vehicles, layers]);

  const globeArcs = useMemo(() => {
    if (!layers.routes) return [];
    return data.deliveries
      .filter((d) => d.origin && d.destination)
      .map((d) => ({
        fromLat: d.origin.lat,
        fromLng: d.origin.lng,
        toLat: d.destination.lat,
        toLng: d.destination.lng,
        color: d.routeSafety === 'Verified' ? '#10B981' : '#FB923C',
      }));
  }, [data.deliveries, layers.routes]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Live Disaster Map
            </h1>
            {mockMode && (
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                Demo data · Simulated GPS
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tactical geospatial view of disaster zones, relief requests, depots, camps, fleet units, and delivery corridors.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* 2D / 3D View Toggle */}
          <div className="inline-flex p-1 rounded-lg bg-slate-200/80 dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === '2d'
                  ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>2D Tactical</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === '3d'
                  ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>3D Globe</span>
            </button>
          </div>

          <button
            type="button"
            onClick={loadAll}
            aria-label="Refresh map data"
            className="p-2 rounded-lg bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <MapFilters
        layers={layers}
        onToggleLayer={toggleLayer}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
      />

      {viewMode === '2d' ? (
        <MapView
          emergencies={filteredEmergencies}
          requests={filteredRequests}
          warehouses={data.warehouses}
          camps={data.camps}
          vehicles={data.vehicles}
          deliveries={data.deliveries}
          layers={layers}
          verifiedHazards={[]}
        />
      ) : (
        <Suspense
          fallback={
            <div className="h-[540px] rounded-xl bg-slate-900 flex items-center justify-center text-sm text-slate-400">
              Loading interactive 3D globe...
            </div>
          }
        >
          <MiniGlobe
            markers={globeMarkers}
            arcs={globeArcs}
            heightClass="h-[540px]"
            interactive
            quality={quality3D}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}

      <MapLegend />
    </div>
  );
}

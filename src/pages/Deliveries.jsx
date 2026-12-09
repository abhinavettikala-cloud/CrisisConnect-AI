import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Popup } from 'react-leaflet';
import { Globe, Map as MapIcon, CheckCircle2, Truck, Clock } from 'lucide-react';
import deliveryService from '../services/deliveryService';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSocketEvent } from '../hooks/useSocketEvent';
import GlassCard from '../components/common/GlassCard';
import StatusBadge from '../components/common/StatusBadge';
import { formatTimestamp } from '../utils/formatters';

const MiniGlobe = lazy(() => import('../components/three/MiniGlobe'));

export default function Deliveries() {
  const { mockMode, quality3D } = useAuth();
  const reducedMotion = useReducedMotion();

  const [deliveries, setDeliveries] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [viewMode, setViewMode] = useState('2d');
  const [loading, setLoading] = useState(true);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await deliveryService.getAll();
      if (res.success && Array.isArray(res.data)) {
        setDeliveries(res.data);
        setSelectedId((prev) => prev || res.data[0]?.deliveryId || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries, mockMode]);

  useSocketEvent('vehicleLocationUpdated', (payload) => {
    if (!payload?.deliveryId) return;
    setDeliveries((prev) =>
      prev.map((d) =>
        d.deliveryId === payload.deliveryId
          ? {
              ...d,
              progressPercent: payload.progressPercent ?? d.progressPercent,
              etaMinutes: payload.etaMinutes ?? d.etaMinutes,
              currentPosition: payload.location || d.currentPosition,
            }
          : d
      )
    );
  });

  useSocketEvent('deliveryApproved', loadDeliveries);

  const selected = useMemo(
    () => deliveries.find((d) => d.deliveryId === selectedId) || deliveries[0] || null,
    [deliveries, selectedId]
  );

  const handleAdvanceStatus = async (delivery, nextStatus) => {
    const res = await deliveryService.updateStatus(delivery.deliveryId, nextStatus);
    if (res.success && res.data) {
      setDeliveries((prev) => prev.map((d) => (d.deliveryId === delivery.deliveryId ? res.data : d)));
    }
  };

  const globeMarkers = useMemo(() => {
    if (!selected) return [];
    const list = [];
    if (selected.origin) list.push({ lat: selected.origin.lat, lng: selected.origin.lng, type: 'warehouse' });
    if (selected.destination) list.push({ lat: selected.destination.lat, lng: selected.destination.lng, type: 'disaster' });
    if (selected.currentPosition) list.push({ lat: selected.currentPosition.lat, lng: selected.currentPosition.lng, type: 'vehicle' });
    return list;
  }, [selected]);

  const globeArcs = useMemo(() => {
    if (!selected?.origin || !selected?.destination) return [];
    return [
      {
        fromLat: selected.origin.lat,
        fromLng: selected.origin.lng,
        toLat: selected.destination.lat,
        toLng: selected.destination.lng,
        color: selected.routeSafety === 'Verified' ? '#10B981' : '#FB923C',
      },
    ];
  }, [selected]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Delivery Tracking
            </h1>
            {mockMode && (
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                Demo data · Simulated GPS
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track approved relief convoys, progress percentages, ETAs, route verification labels, and status history.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-slate-200/80 dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              viewMode === '2d'
                ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>2D Route</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              viewMode === '3d'
                ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>3D Route Arc</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-80 rounded-xl bg-slate-200 dark:bg-slate-800/60 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Delivery list */}
          <div className="lg:col-span-5 space-y-3">
            {deliveries.map((del) => {
              const isSelected = selected?.deliveryId === del.deliveryId;
              return (
                <button
                  key={del.deliveryId}
                  type="button"
                  onClick={() => setSelectedId(del.deliveryId)}
                  className={`w-full text-left glass-surface rounded-xl p-4 space-y-2.5 transition-all cursor-pointer ${
                    isSelected ? 'border-cyan-400/70 ring-1 ring-cyan-400/30' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-600 dark:text-cyan-400">
                      {del.deliveryId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={del.routeSafety || 'Unverified'} />
                      <StatusBadge status={del.deliveryStatus} />
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {del.destination?.name}
                  </p>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Truck className="w-3.5 h-3.5" /> {del.vehicleId}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5" /> ETA {del.etaMinutes} min
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        del.deliveryStatus === 'Delivered' ? 'bg-emerald-500' : 'bg-cyan-500'
                      }`}
                      style={{ width: `${del.progressPercent || 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected delivery detail + map / 3D arc */}
          <div className="lg:col-span-7 space-y-5">
            {selected && (
              <>
                <GlassCard className="p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {selected.deliveryId} · {selected.origin?.name} → {selected.destination?.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        Request {selected.requestId} · Vehicle {selected.vehicleId} · Approved by {selected.approvedBy}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {selected.deliveryStatus === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceStatus(selected, 'In Transit')}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 cursor-pointer"
                        >
                          Mark In Transit
                        </button>
                      )}
                      {selected.deliveryStatus === 'In Transit' && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceStatus(selected, 'Delivered')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirm Delivered</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Cargo manifest */}
                  <div className="flex flex-wrap gap-2">
                    {(selected.supplies || []).map((s) => (
                      <div
                        key={s.item}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800 text-xs font-mono"
                      >
                        {s.item}: <strong>{s.quantity}</strong>
                      </div>
                    ))}
                  </div>

                  {/* 2D Map or 3D Route Arc */}
                  {viewMode === '2d' ? (
                    <div className="h-72 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 relative z-0">
                      <MapContainer
                        key={selected.deliveryId}
                        center={[
                          selected.currentPosition?.lat || selected.destination?.lat || 26.18,
                          selected.currentPosition?.lng || selected.destination?.lng || 91.75,
                        ]}
                        zoom={10}
                        className="w-full h-full"
                      >
                        <TileLayer
                          attribution='&copy; OpenStreetMap contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {selected.routeWaypoints && (
                          <Polyline
                            positions={selected.routeWaypoints}
                            pathOptions={{
                              color: selected.routeSafety === 'Verified' ? '#10B981' : '#F59E0B',
                              weight: 4,
                              dashArray: selected.routeSafety === 'Verified' ? undefined : '7 7',
                            }}
                          />
                        )}
                        {selected.origin && (
                          <CircleMarker
                            center={[selected.origin.lat, selected.origin.lng]}
                            radius={8}
                            pathOptions={{ color: '#3B82F6', fillColor: '#3B82F6', fillOpacity: 0.9 }}
                          >
                            <Popup>Origin: {selected.origin.name}</Popup>
                          </CircleMarker>
                        )}
                        {selected.destination && (
                          <CircleMarker
                            center={[selected.destination.lat, selected.destination.lng]}
                            radius={9}
                            pathOptions={{ color: '#EF4444', fillColor: '#EF4444', fillOpacity: 0.85 }}
                          >
                            <Popup>Destination: {selected.destination.name}</Popup>
                          </CircleMarker>
                        )}
                        {selected.currentPosition && (
                          <CircleMarker
                            center={[selected.currentPosition.lat, selected.currentPosition.lng]}
                            radius={7}
                            pathOptions={{ color: '#22D3EE', fillColor: '#22D3EE', fillOpacity: 1 }}
                          >
                            <Popup>
                              {selected.vehicleId} ({selected.progressPercent}% · Simulated GPS)
                            </Popup>
                          </CircleMarker>
                        )}
                      </MapContainer>
                    </div>
                  ) : (
                    <Suspense
                      fallback={
                        <div className="h-72 rounded-xl bg-slate-900 flex items-center justify-center text-xs text-slate-400">
                          Loading 3D delivery arc...
                        </div>
                      }
                    >
                      <MiniGlobe
                        markers={globeMarkers}
                        arcs={globeArcs}
                        heightClass="h-72"
                        interactive
                        quality={quality3D}
                        reducedMotion={reducedMotion}
                      />
                    </Suspense>
                  )}

                  {/* Status History */}
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
                      Delivery Status History
                    </h3>
                    <ol className="space-y-2">
                      {(selected.statusHistory || []).map((item, idx) => (
                        <li
                          key={`${item.status}-${idx}`}
                          className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-slate-50 dark:bg-[#081020] border border-slate-200 dark:border-slate-800 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {item.status}
                            </span>
                            <p className="text-slate-600 dark:text-slate-400 mt-0.5">{item.note}</p>
                          </div>
                          <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {formatTimestamp(item.timestamp)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </GlassCard>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, MapPin } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import warehouseService from '../services/warehouseService';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/common/GlassCard';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import { formatNumber } from '../utils/formatters';

export default function Warehouses() {
  const { mockMode } = useAuth();
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    region: '',
    address: '',
    lat: '26.15',
    lng: '91.74',
    capacity: '10000',
    currentStock: '5000',
    status: 'Operational',
    manager: '',
  });
  const [formError, setFormError] = useState('');

  const loadWarehouses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await warehouseService.getAll();
      if (res.success) setWarehouses(res.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWarehouses();
  }, [loadWarehouses, mockMode]);

  const openAdd = () => {
    setEditing(null);
    setFormError('');
    setForm({
      name: '',
      region: '',
      address: '',
      lat: '26.15',
      lng: '91.74',
      capacity: '12000',
      currentStock: '6000',
      status: 'Operational',
      manager: '',
    });
    setModalOpen(true);
  };

  const openEdit = (wh) => {
    setEditing(wh);
    setFormError('');
    setForm({
      name: wh.name,
      region: wh.region,
      address: wh.location?.address || '',
      lat: String(wh.location?.lat ?? 26.15),
      lng: String(wh.location?.lng ?? 91.74),
      capacity: String(wh.capacity),
      currentStock: String(wh.currentStock),
      status: wh.status,
      manager: wh.manager || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Warehouse name is required.');
      return;
    }
    if (Number(form.capacity) <= 0) {
      setFormError('Capacity must be greater than 0.');
      return;
    }

    const res = editing
      ? await warehouseService.update(editing.warehouseId, form)
      : await warehouseService.create(form);

    if (res.success && res.data) {
      if (editing) {
        setWarehouses((prev) => prev.map((w) => (w.warehouseId === editing.warehouseId ? res.data : w)));
      } else {
        setWarehouses((prev) => [res.data, ...prev]);
      }
      setModalOpen(false);
    } else {
      setFormError(res.error || 'Failed to save warehouse.');
    }
  };

  const inputClass =
    'w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#070B14] border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Warehouse Management
            </h1>
            {mockMode && (
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                Demo data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Regional logistics depots, storage utilization, and staging readiness.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Warehouse</span>
        </button>
      </div>

      {/* Warehouse Geographic Map */}
      <div className="h-72 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 relative z-0">
        <MapContainer center={[26.0, 75.0]} zoom={3} className="w-full h-full">
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {warehouses.map((wh) => (
            <CircleMarker
              key={wh.warehouseId}
              center={[wh.location.lat, wh.location.lng]}
              radius={9}
              pathOptions={{
                color: wh.status === 'Low Stock' ? '#F97316' : '#3B82F6',
                fillColor: wh.status === 'Low Stock' ? '#F97316' : '#3B82F6',
                fillOpacity: 0.85,
              }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <p className="font-mono font-bold text-blue-400">{wh.warehouseId}</p>
                  <p className="font-semibold">{wh.name}</p>
                  <p>
                    Stock: {formatNumber(wh.currentStock)} / {formatNumber(wh.capacity)}
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      {/* Warehouse Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800/60 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {warehouses.map((wh) => {
            const pct = Math.min(100, Math.round((wh.currentStock / Math.max(1, wh.capacity)) * 100));
            return (
              <GlassCard key={wh.warehouseId} hover className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400">
                        {wh.warehouseId}
                      </span>
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        {wh.name}
                      </h2>
                    </div>
                    <StatusBadge status={wh.status} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{wh.location?.address}</span>
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">Capacity Fill</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {formatNumber(wh.currentStock)} / {formatNumber(wh.capacity)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pct < 35 ? 'bg-orange-500' : 'bg-blue-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Manager: {wh.manager}</span>
                  <button
                    type="button"
                    onClick={() => openEdit(wh)}
                    className="inline-flex items-center gap-1 font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Warehouse — ${editing.warehouseId}` : 'Register Relief Warehouse'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <p className="text-xs text-red-500">{formError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Warehouse Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Region</label>
              <input
                type="text"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputClass}
              >
                <option value="Operational">Operational</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Street Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Capacity (units) *</label>
              <input
                type="number"
                min="1"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Current Stock (units)</label>
              <input
                type="number"
                min="0"
                value={form.currentStock}
                onChange={(e) => setForm({ ...form, currentStock: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Depot Manager</label>
              <input
                type="text"
                value={form.manager}
                onChange={(e) => setForm({ ...form, manager: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 cursor-pointer"
            >
              {editing ? 'Update Warehouse' : 'Save Warehouse'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

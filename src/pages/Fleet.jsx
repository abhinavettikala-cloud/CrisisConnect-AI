import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, LayoutGrid, Table2, Fuel, Search, Edit3 } from 'lucide-react';
import vehicleService from '../services/vehicleService';
import warehouseService from '../services/warehouseService';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/common/GlassCard';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import { formatNumber } from '../utils/formatters';

const STATUS_FILTERS = ['All', 'Available', 'Assigned', 'On the Way', 'Maintenance'];

export default function Fleet() {
  const { globalSearch = '' } = useOutletContext() || {};
  const { mockMode } = useAuth();

  const [vehicles, setVehicles] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('table');
  const [statusFilter, setStatusFilter] = useState('All');
  const [localSearch, setLocalSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    type: 'Heavy Relief Truck',
    driver: '',
    warehouseId: 'WH-01',
    capacityKg: '5000',
    currentLoadKg: '0',
    fuelPercent: '95',
    status: 'Available',
  });
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, wRes] = await Promise.all([vehicleService.getAll(), warehouseService.getAll()]);
      if (vRes.success) setVehicles(vRes.data || []);
      if (wRes.success) setWarehouses(wRes.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, mockMode]);

  const combinedSearch = (localSearch || globalSearch || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    return vehicles.filter((v) => {
      if (statusFilter !== 'All' && v.status !== statusFilter) return false;
      if (combinedSearch) {
        const hay = `${v.vehicleId} ${v.name} ${v.type} ${v.driver} ${v.location?.label || ''} ${v.status}`.toLowerCase();
        if (!hay.includes(combinedSearch)) return false;
      }
      return true;
    });
  }, [vehicles, statusFilter, combinedSearch]);

  const openAdd = () => {
    setEditing(null);
    setFormError('');
    setForm({
      name: '',
      type: 'Heavy Relief Truck',
      driver: '',
      warehouseId: warehouses[0]?.warehouseId || 'WH-01',
      capacityKg: '6000',
      currentLoadKg: '0',
      fuelPercent: '100',
      status: 'Available',
    });
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setFormError('');
    setForm({
      name: v.name,
      type: v.type,
      driver: v.driver,
      warehouseId: v.warehouseId,
      capacityKg: String(v.capacityKg),
      currentLoadKg: String(v.currentLoadKg),
      fuelPercent: String(v.fuelPercent),
      status: v.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.driver.trim()) {
      setFormError('Vehicle name and driver are required.');
      return;
    }
    const res = editing
      ? await vehicleService.update(editing.vehicleId, form)
      : await vehicleService.create(form);

    if (res.success && res.data) {
      if (editing) {
        setVehicles((prev) => prev.map((v) => (v.vehicleId === editing.vehicleId ? res.data : v)));
      } else {
        setVehicles((prev) => [res.data, ...prev]);
      }
      setModalOpen(false);
    } else {
      setFormError(res.error || 'Failed to save vehicle.');
    }
  };

  const columns = [
    {
      key: 'vehicleId',
      label: 'Vehicle ID',
      sortable: true,
      render: (v) => <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">{v.vehicleId}</span>,
    },
    {
      key: 'name',
      label: 'Unit & Type',
      sortable: true,
      render: (v) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{v.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{v.type}</p>
        </div>
      ),
    },
    { key: 'driver', label: 'Driver', sortable: true },
    {
      key: 'location',
      label: 'Location',
      sortValue: (v) => v.location?.label || '',
      render: (v) => <span className="text-xs text-slate-600 dark:text-slate-300">{v.location?.label}</span>,
    },
    {
      key: 'capacityKg',
      label: 'Load / Capacity',
      sortable: true,
      align: 'right',
      render: (v) => (
        <span className="font-mono text-xs">
          {formatNumber(v.currentLoadKg)} / {formatNumber(v.capacityKg)} kg
        </span>
      ),
    },
    {
      key: 'fuelPercent',
      label: 'Fuel',
      sortable: true,
      align: 'right',
      render: (v) => (
        <span className={`font-mono text-xs font-semibold ${v.fuelPercent < 50 ? 'text-orange-500' : ''}`}>
          {v.fuelPercent}%
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (v) => <StatusBadge status={v.status} />,
    },
    {
      key: 'assignedDeliveryId',
      label: 'Assignment',
      render: (v) => <span className="font-mono text-xs">{v.assignedDeliveryId || 'Standby'}</span>,
    },
    {
      key: 'edit',
      label: '',
      align: 'right',
      render: (v) => (
        <button
          type="button"
          onClick={() => openEdit(v)}
          aria-label={`Edit ${v.vehicleId}`}
          className="p-1.5 rounded text-slate-500 hover:text-cyan-500 cursor-pointer"
        >
          <Edit3 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  const inputClass =
    'w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#070B14] border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Fleet Management
            </h1>
            {mockMode && (
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                Demo data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monitor amphibious trucks, heavy cargo rigs, medical vans, helicopters, and drone units.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-slate-200/80 dark:bg-[#0D1424] border border-slate-300 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setView('table')}
              aria-label="Table view"
              className={`p-1.5 rounded-md cursor-pointer ${
                view === 'table' ? 'bg-white dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-300' : 'text-slate-500'
              }`}
            >
              <Table2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('cards')}
              aria-label="Card view"
              className={`p-1.5 rounded-md cursor-pointer ${
                view === 'cards' ? 'bg-white dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-300' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Vehicle</span>
          </button>
        </div>
      </div>

      <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search fleet..."
            className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 w-48"
          />
        </div>
      </GlassCard>

      {loading ? (
        <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800/60 animate-pulse" />
      ) : view === 'table' ? (
        <DataTable columns={columns} data={filtered} rowKey="vehicleId" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((v) => (
            <GlassCard key={v.vehicleId} hover className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400">{v.vehicleId}</span>
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">{v.name}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{v.type}</p>
                </div>
                <StatusBadge status={v.status} />
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p>Driver: {v.driver}</p>
                <p>Location: {v.location?.label}</p>
                <p className="font-mono tabular-nums">
                  Payload: {formatNumber(v.currentLoadKg)} / {formatNumber(v.capacityKg)} kg
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Fuel className="w-3.5 h-3.5 text-cyan-500" /> {v.fuelPercent}%
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(v)}
                  className="text-cyan-600 dark:text-cyan-400 font-semibold hover:underline cursor-pointer"
                >
                  Update
                </button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update Vehicle — ${editing.vehicleId}` : 'Register Fleet Vehicle'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <p className="text-xs text-red-500">{formError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Vehicle Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Type</label>
              <input
                type="text"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Driver *</label>
              <input
                type="text"
                value={form.driver}
                onChange={(e) => setForm({ ...form, driver: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Home Warehouse</label>
              <select
                value={form.warehouseId}
                onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                className={inputClass}
              >
                {warehouses.map((w) => (
                  <option key={w.warehouseId} value={w.warehouseId}>
                    {w.warehouseId} — {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputClass}
              >
                {STATUS_FILTERS.filter((s) => s !== 'All').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Capacity (kg)</label>
              <input
                type="number"
                min="100"
                value={form.capacityKg}
                onChange={(e) => setForm({ ...form, capacityKg: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Fuel (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.fuelPercent}
                onChange={(e) => setForm({ ...form, fuelPercent: e.target.value })}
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
              {editing ? 'Update Vehicle' : 'Add Vehicle'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

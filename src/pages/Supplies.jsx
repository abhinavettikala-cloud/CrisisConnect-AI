import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, AlertTriangle, Edit3, Trash2, Search } from 'lucide-react';
import supplyService from '../services/supplyService';
import warehouseService from '../services/warehouseService';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/common/GlassCard';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import StatusBadge from '../components/common/StatusBadge';
import { formatNumber } from '../utils/formatters';

const CATEGORIES = [
  'All',
  'Food Packets',
  'Drinking Water',
  'Medicines',
  'First-Aid Kits',
  'Blankets',
  'Emergency Equipment',
];

export default function Supplies() {
  const { globalSearch = '' } = useOutletContext() || {};
  const { mockMode } = useAuth();

  const [supplies, setSupplies] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');
  const [localSearch, setLocalSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: 'Food Packets',
    warehouseId: 'WH-01',
    availableQuantity: '',
    reservedQuantity: '0',
    distributedQuantity: '0',
    minThreshold: '150',
    unit: 'packets',
  });
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, wRes] = await Promise.all([supplyService.getAll(), warehouseService.getAll()]);
      if (sRes.success) setSupplies(sRes.data || []);
      if (wRes.success) setWarehouses(wRes.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, mockMode]);

  const lowStockItems = useMemo(
    () => supplies.filter((s) => s.availableQuantity < s.minThreshold),
    [supplies]
  );

  const combinedSearch = (localSearch || globalSearch || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    return supplies.filter((s) => {
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
      if (warehouseFilter !== 'All' && s.warehouseId !== warehouseFilter) return false;
      if (combinedSearch) {
        const hay = `${s.supplyId} ${s.name} ${s.category} ${s.warehouseId}`.toLowerCase();
        if (!hay.includes(combinedSearch)) return false;
      }
      return true;
    });
  }, [supplies, categoryFilter, warehouseFilter, combinedSearch]);

  const openAdd = () => {
    setEditing(null);
    setFormError('');
    setForm({
      name: '',
      category: 'Food Packets',
      warehouseId: warehouses[0]?.warehouseId || 'WH-01',
      availableQuantity: '',
      reservedQuantity: '0',
      distributedQuantity: '0',
      minThreshold: '150',
      unit: 'units',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFormError('');
    setForm({
      name: item.name,
      category: item.category,
      warehouseId: item.warehouseId,
      availableQuantity: String(item.availableQuantity),
      reservedQuantity: String(item.reservedQuantity),
      distributedQuantity: String(item.distributedQuantity),
      minThreshold: String(item.minThreshold),
      unit: item.unit || 'units',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Supply item name is required.');
      return;
    }
    if (Number(form.availableQuantity) < 0 || form.availableQuantity === '') {
      setFormError('Available quantity must be 0 or greater.');
      return;
    }

    const payload = {
      ...form,
      availableQuantity: Number(form.availableQuantity),
      reservedQuantity: Number(form.reservedQuantity) || 0,
      distributedQuantity: Number(form.distributedQuantity) || 0,
      minThreshold: Number(form.minThreshold) || 100,
    };

    const res = editing
      ? await supplyService.update(editing.supplyId, payload)
      : await supplyService.create(payload);

    if (res.success && res.data) {
      if (editing) {
        setSupplies((prev) => prev.map((s) => (s.supplyId === editing.supplyId ? res.data : s)));
      } else {
        setSupplies((prev) => [res.data, ...prev]);
      }
      setModalOpen(false);
    } else {
      setFormError(res.error || 'Failed to save supply record.');
    }
  };

  const handleDelete = async (supplyId) => {
    const res = await supplyService.remove(supplyId);
    if (res.success) {
      setSupplies((prev) => prev.filter((s) => s.supplyId !== supplyId));
    }
  };

  const columns = [
    {
      key: 'supplyId',
      label: 'ID',
      sortable: true,
      render: (s) => <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400">{s.supplyId}</span>,
    },
    {
      key: 'name',
      label: 'Supply Item',
      sortable: true,
      render: (s) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{s.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{s.category}</p>
        </div>
      ),
    },
    {
      key: 'warehouseId',
      label: 'Warehouse',
      sortable: true,
      render: (s) => <span className="font-mono text-xs">{s.warehouseId}</span>,
    },
    {
      key: 'availableQuantity',
      label: 'Available',
      sortable: true,
      align: 'right',
      render: (s) => (
        <span className={`font-mono font-semibold ${s.availableQuantity < s.minThreshold ? 'text-orange-500' : ''}`}>
          {formatNumber(s.availableQuantity)} {s.unit}
        </span>
      ),
    },
    {
      key: 'reservedQuantity',
      label: 'Reserved',
      sortable: true,
      align: 'right',
      render: (s) => <span className="font-mono">{formatNumber(s.reservedQuantity)}</span>,
    },
    {
      key: 'distributedQuantity',
      label: 'Distributed',
      sortable: true,
      align: 'right',
      render: (s) => <span className="font-mono">{formatNumber(s.distributedQuantity)}</span>,
    },
    {
      key: 'stockStatus',
      label: 'Status',
      render: (s) => (
        <StatusBadge status={s.availableQuantity < s.minThreshold ? 'Low Stock' : 'Operational'} />
      ),
    },
    {
      key: 'actions',
      label: 'Manage',
      align: 'right',
      render: (s) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(s)}
            aria-label={`Edit ${s.name}`}
            className="p-1.5 rounded-md text-slate-500 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(s.supplyId)}
            aria-label={`Delete ${s.name}`}
            className="p-1.5 rounded-md text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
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
              Supply Management
            </h1>
            {mockMode && (
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                Demo data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track available, reserved, and distributed relief inventory across all warehouses with low-stock thresholds.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Supply Stock</span>
        </button>
      </div>

      {lowStockItems.length > 0 && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-orange-500/10 border border-orange-500/30 text-xs text-orange-800 dark:text-orange-200">
          <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Low-Stock Warnings ({lowStockItems.length}):</strong>{' '}
            {lowStockItems.map((i) => `${i.name} at ${i.warehouseId} (${i.availableQuantity} left)`).join(' · ')}
          </div>
        </div>
      )}

      <GlassCard className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by warehouse"
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="All">All Warehouses</option>
            {warehouses.map((w) => (
              <option key={w.warehouseId} value={w.warehouseId}>
                {w.warehouseId} — {w.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search supplies..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 w-44"
            />
          </div>
        </div>
      </GlassCard>

      {loading ? (
        <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800/60 animate-pulse" />
      ) : (
        <DataTable columns={columns} data={filtered} rowKey="supplyId" />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update Supply — ${editing.supplyId}` : 'Add New Supply Stock'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <p className="text-xs text-red-500">{formError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Item Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputClass}
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Warehouse</label>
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
              <label className="block text-xs font-medium mb-1">Available Quantity *</label>
              <input
                type="number"
                min="0"
                value={form.availableQuantity}
                onChange={(e) => setForm({ ...form, availableQuantity: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reserved Quantity</label>
              <input
                type="number"
                min="0"
                value={form.reservedQuantity}
                onChange={(e) => setForm({ ...form, reservedQuantity: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Low-Stock Threshold</label>
              <input
                type="number"
                min="0"
                value={form.minThreshold}
                onChange={(e) => setForm({ ...form, minThreshold: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Unit</label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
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
              {editing ? 'Update Stock' : 'Save Supply'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

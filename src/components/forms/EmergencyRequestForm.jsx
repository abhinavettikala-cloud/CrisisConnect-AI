import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';

const DISASTER_TYPES = ['Flood', 'Wildfire', 'Cyclone', 'Earthquake', 'Landslide', 'Extreme Weather'];
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export function EmergencyRequestForm({ onSubmit, onCancel, submitting = false }) {
  const [form, setForm] = useState({
    location: '',
    disasterType: 'Flood',
    affectedPeople: '',
    foodPackets: '',
    waterBottles: '',
    firstAidKits: '',
    priority: 'Critical',
    lat: '26.1920',
    lng: '91.7510',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  const update = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.location.trim() || form.location.trim().length < 3) {
      next.location = 'Location must be at least 3 characters.';
    }
    if (!form.affectedPeople || Number(form.affectedPeople) <= 0) {
      next.affectedPeople = 'Enter a valid affected population (> 0).';
    }
    if (Number(form.foodPackets) < 0 || form.foodPackets === '') {
      next.foodPackets = 'Enter 0 or more food packets.';
    }
    if (Number(form.waterBottles) < 0 || form.waterBottles === '') {
      next.waterBottles = 'Enter 0 or more water bottles.';
    }
    if (Number(form.firstAidKits) < 0 || form.firstAidKits === '') {
      next.firstAidKits = 'Enter 0 or more medical / first-aid kits.';
    }
    const latNum = Number(form.lat);
    const lngNum = Number(form.lng);
    if (Number.isNaN(latNum) || latNum < -90 || latNum > 90) {
      next.lat = 'Latitude must be between -90 and 90.';
    }
    if (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      next.lng = 'Longitude must be between -180 and 180.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit?.({
      ...form,
      affectedPeople: Number(form.affectedPeople),
      foodPackets: Number(form.foodPackets),
      waterBottles: Number(form.waterBottles),
      firstAidKits: Number(form.firstAidKits),
      lat: Number(form.lat),
      lng: Number(form.lng),
    });
  };

  const inputClass =
    'w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#070B14] border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-cyan-500 focus:outline-none';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label htmlFor="req-location" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Location / Village / Sector *
          </label>
          <input
            id="req-location"
            type="text"
            value={form.location}
            onChange={(e) => update('location', e.target.value)}
            placeholder="e.g., Willow Creek Village, Sector 7"
            className={inputClass}
          />
          {errors.location && (
            <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> {errors.location}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="req-type" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Disaster Type *
          </label>
          <select
            id="req-type"
            value={form.disasterType}
            onChange={(e) => update('disasterType', e.target.value)}
            className={inputClass}
          >
            {DISASTER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="req-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Priority *
          </label>
          <select
            id="req-priority"
            value={form.priority}
            onChange={(e) => update('priority', e.target.value)}
            className={inputClass}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="req-people" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Affected People *
          </label>
          <input
            id="req-people"
            type="number"
            min="1"
            value={form.affectedPeople}
            onChange={(e) => update('affectedPeople', e.target.value)}
            placeholder="500"
            className={inputClass}
          />
          {errors.affectedPeople && <p className="mt-1 text-xs text-red-500">{errors.affectedPeople}</p>}
        </div>

        <div>
          <label htmlFor="req-food" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Food Packets *
          </label>
          <input
            id="req-food"
            type="number"
            min="0"
            value={form.foodPackets}
            onChange={(e) => update('foodPackets', e.target.value)}
            placeholder="200"
            className={inputClass}
          />
          {errors.foodPackets && <p className="mt-1 text-xs text-red-500">{errors.foodPackets}</p>}
        </div>

        <div>
          <label htmlFor="req-water" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Drinking Water Bottles *
          </label>
          <input
            id="req-water"
            type="number"
            min="0"
            value={form.waterBottles}
            onChange={(e) => update('waterBottles', e.target.value)}
            placeholder="500"
            className={inputClass}
          />
          {errors.waterBottles && <p className="mt-1 text-xs text-red-500">{errors.waterBottles}</p>}
        </div>

        <div>
          <label htmlFor="req-med" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Medical / First-Aid Kits *
          </label>
          <input
            id="req-med"
            type="number"
            min="0"
            value={form.firstAidKits}
            onChange={(e) => update('firstAidKits', e.target.value)}
            placeholder="50"
            className={inputClass}
          />
          {errors.firstAidKits && <p className="mt-1 text-xs text-red-500">{errors.firstAidKits}</p>}
        </div>

        <div>
          <label htmlFor="req-lat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Latitude
          </label>
          <input
            id="req-lat"
            type="number"
            step="0.0001"
            value={form.lat}
            onChange={(e) => update('lat', e.target.value)}
            className={`${inputClass} font-mono`}
          />
          {errors.lat && <p className="mt-1 text-xs text-red-500">{errors.lat}</p>}
        </div>

        <div>
          <label htmlFor="req-lng" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Longitude
          </label>
          <input
            id="req-lng"
            type="number"
            step="0.0001"
            value={form.lng}
            onChange={(e) => update('lng', e.target.value)}
            className={`${inputClass} font-mono`}
          />
          {errors.lng && <p className="mt-1 text-xs text-red-500">{errors.lng}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="req-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Field Notes
          </label>
          <textarea
            id="req-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
            placeholder="Access constraints, shelter staging points, urgent medical needs..."
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Registering...' : 'Register Relief Request'}
        </button>
      </div>
    </form>
  );
}

export default EmergencyRequestForm;

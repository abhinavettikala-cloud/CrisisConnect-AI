import React from 'react';
import { CloudRain, Wind, Eye, Thermometer } from 'lucide-react';
import GlassCard from '../common/GlassCard';
import { formatTimestamp } from '../../utils/formatters';

export function WeatherCard({ weather }) {
  if (!weather) return null;

  return (
    <GlassCard className="p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Weather Conditions
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{weather.region}</p>
        </div>
        {weather.isMock && (
          <span className="text-[10px] font-mono text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded whitespace-nowrap">
            Demo data
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 py-1">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/12 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <CloudRain className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {weather.condition}
            </p>
            <p className="text-xs text-orange-600 dark:text-orange-400 font-medium">
              Corridor Risk: {weather.riskLevel}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {weather.temperatureC}°C
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 tabular-nums">
          <Thermometer className="w-3.5 h-3.5 text-cyan-500 shrink-0" aria-hidden="true" />
          <span>{weather.rainfallMmHr} mm/hr</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 tabular-nums">
          <Wind className="w-3.5 h-3.5 text-blue-500 shrink-0" aria-hidden="true" />
          <span>{weather.windKmh} km/h</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 tabular-nums">
          <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span>{weather.visibilityKm} km vis</span>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span>Source: {weather.source}</span>
        <span>Fetched: {formatTimestamp(weather.fetchedAt)}</span>
      </div>
    </GlassCard>
  );
}

export default WeatherCard;

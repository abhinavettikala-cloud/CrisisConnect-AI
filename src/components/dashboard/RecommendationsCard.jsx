import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import GlassCard from '../common/GlassCard';
import PriorityBadge from '../common/PriorityBadge';

export function RecommendationsCard({ recommendations = [] }) {
  return (
    <GlassCard className="p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
          AI Coordinator Recommendations
        </h3>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Human sign-off required
        </span>
      </div>

      <div className="space-y-3">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#09101E] border border-slate-200 dark:border-slate-800 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <PriorityBadge priority={rec.priority} />
              <Link
                to={rec.actionPath}
                className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
              >
                <span>Review</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{rec.title}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{rec.detail}</p>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

export default RecommendationsCard;

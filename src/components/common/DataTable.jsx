import React, { useMemo, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

export function DataTable({
  columns,
  data = [],
  rowKey = 'id',
  initialSort = null,
  onRowClick = null,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust your filters or create a new entry to populate this view.',
  emptyAction = null,
}) {
  const [sortConfig, setSortConfig] = useState(initialSort);

  const sortedData = useMemo(() => {
    if (!sortConfig || !sortConfig.key) return data;
    const col = columns.find((c) => c.key === sortConfig.key);
    const getVal = col?.sortValue || ((row) => row[sortConfig.key]);

    return [...data].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortConfig.direction === 'asc' ? av - bv : bv - av;
      }
      return sortConfig.direction === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [data, columns, sortConfig]);

  const toggleSort = (key) => {
    setSortConfig((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  if (!data || data.length === 0) {
    return (
      <div className="py-12 px-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700/70">
        <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">{emptyTitle}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{emptyDescription}</p>
        {emptyAction && <div className="mt-4">{emptyAction}</div>}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0A1020]">
            {columns.map((col) => {
              const isSorted = sortConfig?.key === col.key;
              return (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {isSorted ? (
                        sortConfig.direction === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-cyan-500" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-cyan-500" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 bg-white dark:bg-[#0D1424]/70">
          {sortedData.map((row, idx) => {
            const key = typeof rowKey === 'function' ? rowKey(row) : row[rowKey] || idx;
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors ${
                  onRowClick
                    ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/45'
                    : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/25'
                }`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-sm text-slate-800 dark:text-slate-200 ${
                      col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                    } ${col.className || ''}`}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;

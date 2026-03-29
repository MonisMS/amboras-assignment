'use client';

import { ReactNode } from 'react';

export type DateRange = 'today' | '7d' | '30d' | 'custom';

const DATE_RANGES: { key: DateRange; label: string }[] = [
  { key: 'today',  label: 'Today'  },
  { key: '7d',     label: '7D'     },
  { key: '30d',    label: '30D'    },
  { key: 'custom', label: 'Custom' },
];

interface DashboardLayoutProps {
  store:              { id: string; name: string } | null;
  activeRange:        DateRange;
  customFrom:         string;
  customTo:           string;
  onSelectRange:      (range: DateRange) => void;
  onCustomFromChange: (v: string) => void;
  onCustomToChange:   (v: string) => void;
  onApplyCustom:      () => void;
  onLogout:           () => void;
  children:           ReactNode;
}

export function DashboardLayout({
  store,
  activeRange,
  customFrom,
  customTo,
  onSelectRange,
  onCustomFromChange,
  onCustomToChange,
  onApplyCustom,
  onLogout,
  children,
}: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Sticky navigation ──────────────────────────────────────────────── */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">

        {/* Main nav row */}
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-6">

          {/* ── LEFT: live indicator + store identity ── */}
          <div className="flex items-center gap-4 flex-shrink-0">

            {/* Live dot */}
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-xs font-medium text-gray-500 tracking-wide">Live</span>
            </div>

            {/* Vertical rule */}
            <div className="w-px h-5 bg-gray-200" />

            {/* Store name + subtitle */}
            <div className="flex flex-col leading-tight">
              <span className="text-lg font-semibold text-gray-900 leading-snug">
                {store?.name ?? 'Loading…'}
              </span>
              <span className="text-sm text-gray-500">Analytics Dashboard</span>
            </div>
          </div>

          {/* ── CENTER: segmented date range control ── */}
          <div className="flex items-center gap-0.5 bg-gray-100 rounded-lg p-0.5">
            {DATE_RANGES.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => onSelectRange(key)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 ${
                  activeRange === key
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* ── RIGHT: sign out ── */}
          <button
            onClick={onLogout}
            className="flex-shrink-0 px-3 py-1.5 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:text-gray-900 hover:border-gray-300 hover:bg-gray-50 transition-colors duration-150"
          >
            Sign out
          </button>
        </div>

        {/* Custom date sub-bar */}
        {activeRange === 'custom' && (
          <div className="border-t border-gray-100 bg-gray-50">
            <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-3">
              <span className="text-xs text-gray-500 flex-shrink-0">Custom range:</span>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => onCustomFromChange(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow duration-150"
              />
              <span className="text-xs text-gray-500">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => onCustomToChange(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow duration-150"
              />
              <button
                onClick={onApplyCustom}
                className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors duration-150 font-medium"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ── Page content ───────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {children}
      </main>
    </div>
  );
}

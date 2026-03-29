'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '../../components/DashboardLayout';
import type { DateRange }   from '../../components/DashboardLayout';
import { KPIGrid }          from '../../components/KPIGrid';
import { RevenueTrend }     from '../../components/RevenueTrend';
import { EventBreakdown }   from '../../components/EventBreakdown';
import { FunnelFlow }       from '../../components/FunnelFlow';
import { TopProducts }      from '../../components/TopProducts';
import { RecentActivity }   from '../../components/RecentActivity';
import {
  useOverview,
  useTopProducts,
  useRecentActivity,
  useRevenueTrend,
} from '../../hooks/useAnalytics';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toISODate(d: Date): string {
  return d.toISOString().split('T')[0];
}

// Converts a named range to { from, to } ISO date strings
function rangeToDate(range: Exclude<DateRange, 'custom'>): { from: string; to: string } {
  const today = new Date();
  const to    = toISODate(today);

  switch (range) {
    case 'today':
      return { from: to, to };
    case '7d': {
      const d = new Date(today); d.setDate(d.getDate() - 6);
      return { from: toISODate(d), to };
    }
    case '30d': {
      const d = new Date(today); d.setDate(d.getDate() - 29);
      return { from: toISODate(d), to };
    }
  }
}

// Period label shown in TopProducts card header
function getPeriodLabel(range: DateRange): string {
  switch (range) {
    case 'today':  return 'Today';
    case '7d':     return 'Last 7 days';
    case '30d':    return 'Last 30 days';
    case 'custom': return 'Custom range';
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Store {
  id:   string;
  name: string;
}

export default function DashboardPage() {
  const router = useRouter();

  const [store, setStore]         = useState<Store | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Global date range — drives the Top Products query
  const [activeRange, setActiveRange] = useState<DateRange>('30d');
  const [customFrom, setCustomFrom]   = useState('');
  const [customTo, setCustomTo]       = useState('');
  const [appliedFrom, setAppliedFrom] = useState<string | undefined>(undefined);
  const [appliedTo, setAppliedTo]     = useState<string | undefined>(undefined);

  // Auth guard — runs once client-side; also seeds the initial date range
  useEffect(() => {
    const token    = localStorage.getItem('token');
    const storeRaw = localStorage.getItem('store');

    if (!token) {
      router.replace('/login');
      return;
    }

    if (storeRaw) setStore(JSON.parse(storeRaw) as Store);

    const { from, to } = rangeToDate('30d');
    setAppliedFrom(from);
    setAppliedTo(to);

    setAuthReady(true);
  }, [router]);

  // ─── Data ───────────────────────────────────────────────────────────────────

  const { data: overview,       isLoading: overviewLoading,  error: overviewError  } = useOverview();
  const { data: trend,          isLoading: trendLoading,     error: trendError     } = useRevenueTrend();
  const { data: topProducts,    isLoading: productsLoading,  error: productsError  } = useTopProducts(appliedFrom, appliedTo);
  const { data: recentActivity, isLoading: activityLoading,  error: activityError  } = useRecentActivity();

  // ─── Actions ────────────────────────────────────────────────────────────────

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('store');
    router.replace('/login');
  }

  function selectRange(range: DateRange) {
    setActiveRange(range);
    if (range === 'custom') return;
    const { from, to } = rangeToDate(range);
    setAppliedFrom(from);
    setAppliedTo(to);
  }

  function applyCustomRange() {
    setAppliedFrom(customFrom || undefined);
    setAppliedTo(customTo   || undefined);
  }

  // ─── Derived ────────────────────────────────────────────────────────────────

  // 14-day revenue values reused as sparkline data in the featured KPI card
  const sparklineData = trend?.trend.map((p) => p.revenue) ?? [];

  const anyError = overviewError ?? trendError ?? productsError ?? activityError;

  if (!authReady) return null;

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <DashboardLayout
      store={store}
      activeRange={activeRange}
      customFrom={customFrom}
      customTo={customTo}
      onSelectRange={selectRange}
      onCustomFromChange={setCustomFrom}
      onCustomToChange={setCustomTo}
      onApplyCustom={applyCustomRange}
      onLogout={handleLogout}
    >

      {/* Error banner */}
      {anyError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
          ⚠ Some data failed to load — retrying automatically.
        </div>
      )}

      {/* ── KPI cards ──────────────────────────────────────────────────────── */}
      <KPIGrid
        overview={overview}
        sparklineData={sparklineData}
        loading={overviewLoading}
      />

      {/* ── Revenue hero chart ─────────────────────────────────────────────── */}
      <RevenueTrend
        trend={trend?.trend ?? []}
        loading={trendLoading}
      />

      {/* ── Funnel: open section with light bg grouping ───────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm transition-all duration-200 hover:shadow-md hover:border-gray-300">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2">
            <EventBreakdown
              events={overview?.events ?? {}}
              loading={overviewLoading}
            />
          </div>
          <div className="lg:col-span-3">
            <FunnelFlow
              events={overview?.events ?? {}}
              loading={overviewLoading}
            />
          </div>
        </div>
      </div>

      {/* ── Top products — full-width table hybrid ─────────────────────────── */}
      <TopProducts
        products={topProducts?.products ?? []}
        loading={productsLoading}
        periodLabel={getPeriodLabel(activeRange)}
      />

      {/* ── Recent activity — live feed ────────────────────────────────────── */}
      <RecentActivity
        events={recentActivity?.events ?? []}
        loading={activityLoading}
      />

    </DashboardLayout>
  );
}

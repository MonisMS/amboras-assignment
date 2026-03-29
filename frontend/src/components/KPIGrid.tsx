import { MetricCard } from './MetricCard';
import type { OverviewData } from '../lib/api';

interface KPIGridProps {
  overview:      OverviewData | undefined;
  sparklineData: number[];
  loading:       boolean;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style:              'currency',
    currency:           'USD',
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

export function KPIGrid({ overview, sparklineData, loading }: KPIGridProps) {
  return (
    <div>
      {/* Section label */}
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        Overview
      </p>

      {/* 2-col on mobile, 4-col on sm+ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">

        <MetricCard
          title="Today"
          value={overview ? formatCurrency(overview.revenue.today) : '—'}
          loading={loading}
        />

        <MetricCard
          title="This Week"
          value={overview ? formatCurrency(overview.revenue.thisWeek) : '—'}
          loading={loading}
        />

        {/* Featured — blue ring + sparkline reusing 14-day trend data */}
        <MetricCard
          title="This Month"
          value={overview ? formatCurrency(overview.revenue.thisMonth) : '—'}
          featured
          sparklineData={loading ? [] : sparklineData}
          loading={loading}
        />

        <MetricCard
          title="Conversion Rate"
          value={overview ? formatPercent(overview.conversionRate) : '—'}
          subtitle={
            overview
              ? `${overview.totalOrders.toLocaleString()} orders total`
              : undefined
          }
          loading={loading}
        />

      </div>
    </div>
  );
}

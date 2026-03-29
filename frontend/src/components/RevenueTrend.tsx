'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendPoint } from '../lib/api';

interface RevenueTrendProps {
  trend: TrendPoint[];
  loading?: boolean;
}

function formatAxisDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTooltipDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month:   'short',
    day:     'numeric',
  });
}

// Short currency for supporting stats (no cents)
function formatShort(v: number): string {
  return new Intl.NumberFormat('en-US', {
    style:              'currency',
    currency:           'USD',
    maximumFractionDigits: 0,
  }).format(v);
}

export function RevenueTrend({ trend, loading }: RevenueTrendProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="h-4 bg-gray-200 rounded w-32 mb-2 animate-pulse" />
            <div className="h-3 bg-gray-100 rounded w-20 animate-pulse" />
          </div>
          <div className="flex gap-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i}>
                <div className="h-3 bg-gray-100 rounded w-10 mb-1.5 animate-pulse" />
                <div className="h-4 bg-gray-200 rounded w-16 animate-pulse" />
              </div>
            ))}
          </div>
        </div>
        <div className="h-52 bg-gray-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  const totalRevenue = trend.reduce((sum, p) => sum + p.revenue, 0);
  const hasData      = totalRevenue > 0;

  // Supporting stats — computed once from trend data already in memory
  const bestPoint  = hasData
    ? trend.reduce((best, p) => (p.revenue > best.revenue ? p : best), trend[0])
    : null;
  const activeDays = trend.filter((p) => p.revenue > 0).length;
  const avgRevenue = activeDays > 0 ? totalRevenue / activeDays : 0;

  const lastDate = trend.length > 0 ? trend[trend.length - 1].date : null;
  const updatedLabel = lastDate
    ? `Updated ${new Date(lastDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
    : null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-gray-300">

      {/* Header: title + subtitle left, supporting stats right */}
      <div className="flex items-start justify-between mb-5 gap-4 flex-wrap">
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Daily Revenue
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Last 14 days{updatedLabel ? ` · ${updatedLabel}` : ''}
          </p>
        </div>

        {hasData && (
          <div className="flex items-center gap-4 sm:gap-6">
            <div>
              <p className="text-xs text-gray-500">Total</p>
              <p className="text-sm font-semibold text-gray-700 tabular-nums">
                {formatShort(totalRevenue)}
              </p>
            </div>
            <div className="w-px h-6 bg-gray-200" />
            <div>
              <p className="text-xs text-gray-500">Best Day</p>
              <p className="text-sm font-semibold text-gray-700 tabular-nums">
                {bestPoint
                  ? `${formatAxisDate(bestPoint.date)} · ${formatShort(bestPoint.revenue)}`
                  : '—'}
              </p>
            </div>
            <div className="w-px h-6 bg-gray-200" />
            <div>
              <p className="text-xs text-gray-500">Avg / Day</p>
              <p className="text-sm font-semibold text-gray-700 tabular-nums">
                {formatShort(avgRevenue)}
              </p>
            </div>
          </div>
        )}
      </div>

      {!hasData ? (
        <div className="h-52 flex items-center justify-center text-sm text-gray-500">
          No revenue data in the last 14 days
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={208}>
          <AreaChart
            data={trend}
            margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
          >
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#2563eb" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#2563eb" stopOpacity={0}    />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e5e7eb"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: '#6b7280' }}
              tickFormatter={formatAxisDate}
              axisLine={false}
              tickLine={false}
              interval={2}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#6b7280' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) =>
                v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v}`
              }
            />
            <Tooltip
              labelFormatter={(label: string) => formatTooltipDate(label)}
              formatter={(value: number, name: string) => {
                if (name === 'revenue') {
                  return [
                    new Intl.NumberFormat('en-US', {
                      style:    'currency',
                      currency: 'USD',
                    }).format(value),
                    'Revenue',
                  ];
                }
                return [value, 'Orders'];
              }}
              contentStyle={{
                fontSize:    12,
                borderRadius: 8,
                border:      '1px solid #e5e7eb',
                boxShadow:   '0 4px 6px -1px rgb(0 0 0 / 0.07)',
              }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#2563eb"
              strokeWidth={2}
              fill="url(#revenueGradient)"
              dot={false}
              activeDot={{ r: 4, fill: '#2563eb', strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

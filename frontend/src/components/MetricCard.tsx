import { Sparkline } from './Sparkline';

interface MetricCardProps {
  title:          string;
  value:          string;
  subtitle?:      string;
  featured?:      boolean;
  sparklineData?: number[];
  loading?:       boolean;
}

export function MetricCard({
  title,
  value,
  subtitle,
  featured = false,
  sparklineData,
  loading,
}: MetricCardProps) {

  // ── Skeleton ──────────────────────────────────────────────────────────────
  // Always uses gray-200 border during loading — no featured styling until data arrives
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <div className="h-3 bg-gray-200 rounded w-20 mb-3 animate-pulse" />
        <div className="h-8 bg-gray-200 rounded w-28 mb-2 animate-pulse" />
        <div className="h-3 bg-gray-100 rounded w-16 animate-pulse" />
      </div>
    );
  }

  // ── Featured variant ──────────────────────────────────────────────────────
  if (featured) {
    return (
      <div className="bg-white rounded-xl border border-blue-200 ring-1 ring-blue-100 p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-blue-300">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">
              {title}
            </p>
            <p className="text-3xl font-bold text-gray-900 mt-1 tabular-nums transition-colors duration-200">
              {value}
            </p>
            {subtitle && (
              <p className="text-xs text-gray-500 mt-1.5">{subtitle}</p>
            )}
          </div>
          {sparklineData && sparklineData.length > 0 && (
            <div className="flex-shrink-0 mt-1 opacity-80">
              <Sparkline data={sparklineData} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Default variant ───────────────────────────────────────────────────────
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-gray-300">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {title}
      </p>
      <p className="text-2xl font-bold text-gray-900 mt-1 tabular-nums">
        {value}
      </p>
      {subtitle && (
        <p className="text-xs text-gray-500 mt-1.5">{subtitle}</p>
      )}
    </div>
  );
}

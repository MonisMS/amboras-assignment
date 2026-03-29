// Horizontal 4-stage conversion flow.
// Shows absolute counts per stage with percentage drop-off between steps.
// Only forward funnel stages — remove_from_cart is intentionally excluded.
const STAGES = [
  {
    key:         'page_view',
    label:       'Views',
    text:        'text-blue-600',
    bg:          'bg-blue-50',
    border:      'border-blue-100',
    hoverBg:     'hover:bg-blue-100',
    hoverBorder: 'hover:border-blue-200',
  },
  {
    key:         'add_to_cart',
    label:       'Added to Cart',
    text:        'text-amber-600',
    bg:          'bg-amber-50',
    border:      'border-amber-100',
    hoverBg:     'hover:bg-amber-100',
    hoverBorder: 'hover:border-amber-200',
  },
  {
    key:         'checkout_started',
    label:       'Checkout',
    text:        'text-purple-600',
    bg:          'bg-purple-50',
    border:      'border-purple-100',
    hoverBg:     'hover:bg-purple-100',
    hoverBorder: 'hover:border-purple-200',
  },
  {
    key:         'purchase',
    label:       'Purchase',
    text:        'text-emerald-600',
    bg:          'bg-emerald-50',
    border:      'border-emerald-100',
    hoverBg:     'hover:bg-emerald-100',
    hoverBorder: 'hover:border-emerald-200',
  },
];

interface FunnelFlowProps {
  events:   Record<string, number>;
  loading?: boolean;
}

export function FunnelFlow({ events, loading }: FunnelFlowProps) {
  if (loading) {
    return (
      <div>
        <div className="h-4 bg-gray-200 rounded w-36 mb-6 animate-pulse" />
        <div className="flex items-stretch gap-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-stretch flex-1">
              {i > 0 && (
                <div className="flex items-center justify-center w-12 flex-shrink-0">
                  <div className="w-5 h-6 bg-gray-200 rounded animate-pulse" />
                </div>
              )}
              <div className="flex-1 h-28 bg-gray-200 rounded-xl animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const counts   = STAGES.map((s) => events[s.key] ?? 0);
  const baseline = counts[0] > 0 ? counts[0] : 1;

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Conversion Flow
        </h3>
        <span className="text-xs text-gray-500">step by step</span>
      </div>

      <div className="flex items-stretch gap-0">
        {STAGES.map((stage, i) => {
          const count    = counts[i];
          const prev     = i > 0 ? counts[i - 1] : count;
          const dropOff  = prev - count;
          // Percentage of users lost between this step and the previous
          const dropPct  = prev > 0 ? Math.round((dropOff / prev) * 100) : 0;
          // Percentage of baseline (page views) who reached this step
          const reachPct = ((count / baseline) * 100).toFixed(1);

          return (
            <div key={stage.key} className="flex items-stretch flex-1">

              {/* ── Arrow zone: direction + drop-off insight ── */}
              {i > 0 && (
                <div className="flex flex-col items-center justify-center w-12 flex-shrink-0 gap-1.5">
                  <span className="text-gray-400 text-base leading-none">→</span>
                  {dropOff > 0 && (
                    <span className="text-xs text-red-600 font-semibold leading-none whitespace-nowrap">
                      ↓ {dropPct}%
                    </span>
                  )}
                </div>
              )}

              {/* ── Stage box ── */}
              <div
                className={`
                  flex-1 flex flex-col items-center justify-center rounded-xl border py-5 px-2
                  transition-colors duration-150 cursor-default
                  ${stage.bg} ${stage.border} ${stage.hoverBg} ${stage.hoverBorder}
                `}
              >
                <p className={`text-xl font-bold tabular-nums ${stage.text}`}>
                  {count.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 mt-1 text-center leading-tight">
                  {stage.label}
                </p>
                <p className="text-xs text-gray-400 tabular-nums mt-1.5">
                  {i === 0 ? '100%' : `${reachPct}% of views`}
                </p>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}

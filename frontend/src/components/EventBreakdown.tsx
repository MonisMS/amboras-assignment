// Funnel order — renders events top-to-bottom in the sequence a customer takes,
// so the drop-off between stages is immediately visible.
const FUNNEL_ORDER = [
  'page_view',
  'add_to_cart',
  'remove_from_cart',
  'checkout_started',
  'purchase',
];

const EVENT_LABEL: Record<string, string> = {
  page_view:          'Page Views',
  add_to_cart:        'Add to Cart',
  remove_from_cart:   'Removed from Cart',
  checkout_started:   'Checkout Started',
  purchase:           'Purchases',
};

interface EventBreakdownProps {
  events:   Record<string, number>;
  loading?: boolean;
}

export function EventBreakdown({ events, loading }: EventBreakdownProps) {
  if (loading) {
    return (
      <div>
        <div className="h-4 bg-gray-200 rounded w-32 mb-5 animate-pulse" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="mb-4">
            <div className="flex justify-between mb-1.5">
              <div className="h-3 bg-gray-200 rounded w-32 animate-pulse" />
              <div className="h-3 bg-gray-200 rounded w-16 animate-pulse" />
            </div>
            <div className="h-2.5 bg-gray-200 rounded-full animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  const pageViews = events['page_view'] ?? 0;

  const rows = FUNNEL_ORDER
    .filter((type) => events[type] !== undefined)
    .map((type) => ({
      type,
      label: EVENT_LABEL[type] ?? type,
      count: events[type],
      pct:   pageViews > 0 ? (events[type] / pageViews) * 100 : 0,
    }));

  const maxCount = Math.max(...rows.map((r) => r.count), 1);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Sales Funnel
        </h3>
        <span className="text-xs text-gray-500">vs. page views</span>
      </div>

      <div className="space-y-4">
        {rows.map((row) => (
          <div key={row.type}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-700">{row.label}</span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 tabular-nums">
                  {row.count.toLocaleString()}
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums w-14 text-right ${
                    row.type === 'page_view'
                      ? 'text-gray-500'
                      : row.type === 'purchase'
                      ? 'text-emerald-600'
                      : row.type === 'remove_from_cart'
                      ? 'text-red-600'
                      : 'text-blue-600'
                  }`}
                >
                  {row.type === 'page_view' ? '100%' : `${row.pct.toFixed(1)}%`}
                </span>
              </div>
            </div>
            <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  row.type === 'page_view'
                    ? 'bg-gray-500'
                    : row.type === 'purchase'
                    ? 'bg-emerald-500'
                    : row.type === 'remove_from_cart'
                    ? 'bg-red-500'
                    : 'bg-blue-600'
                }`}
                style={{ width: `${(row.count / maxCount) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

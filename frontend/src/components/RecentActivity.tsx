import { RecentEvent } from '../lib/api';

// ─── Icon zone ────────────────────────────────────────────────────────────────
const EVENT_ICON: Record<string, { char: string; className: string }> = {
  page_view:        { char: '◎', className: 'bg-gray-100 text-gray-500'        },
  add_to_cart:      { char: '+', className: 'bg-amber-100 text-amber-600'       },
  remove_from_cart: { char: '−', className: 'bg-red-100 text-red-500'           },
  checkout_started: { char: '→', className: 'bg-purple-100 text-purple-600'     },
  purchase:         { char: '✓', className: 'bg-emerald-100 text-emerald-600'   },
};

// ─── Badge ────────────────────────────────────────────────────────────────────
const EVENT_BADGE: Record<string, string> = {
  page_view:        'bg-gray-100 text-gray-600',
  add_to_cart:      'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  remove_from_cart: 'bg-red-50 text-red-600 ring-1 ring-red-200',
  checkout_started: 'bg-purple-50 text-purple-700 ring-1 ring-purple-200',
  purchase:         'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
};

const EVENT_LABEL: Record<string, string> = {
  page_view:        'View',
  add_to_cart:      'Add to Cart',
  remove_from_cart: 'Removed',
  checkout_started: 'Checkout',
  purchase:         'Purchase',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateTime(iso: string): string {
  const d    = new Date(iso);
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${date}, ${time}`;
}

function describeEventParts(event: RecentEvent): { main: string; amount?: string } {
  const d = event.data as Record<string, string | number>;
  switch (event.eventType) {
    case 'page_view':
      return { main: String(d.url ?? '') };
    case 'purchase':
      return {
        main:   String(d.product_name ?? d.product_id ?? ''),
        amount: `$${Number(d.amount).toFixed(2)}`,
      };
    case 'add_to_cart':
    case 'remove_from_cart':
    case 'checkout_started':
      return { main: String(d.product_name ?? d.product_id ?? '') };
    default:
      return { main: '' };
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

interface RecentActivityProps {
  events:   RecentEvent[];
  loading?: boolean;
}

export function RecentActivity({ events, loading }: RecentActivityProps) {
  if (loading) {
    return (
      <div>
        {/* Header skeleton */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-gray-200 rounded-full animate-pulse" />
            <div className="h-4 bg-gray-200 rounded w-32 animate-pulse" />
            <div className="h-5 bg-gray-200 rounded-md w-10 animate-pulse" />
          </div>
          <div className="h-3 bg-gray-200 rounded w-16 animate-pulse" />
        </div>
        {/* Row skeletons */}
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 py-2.5">
            <div className="w-7 h-7 bg-gray-200 rounded-full animate-pulse flex-shrink-0" />
            <div className="h-5 bg-gray-200 rounded-md w-20 animate-pulse flex-shrink-0" />
            <div className="h-4 bg-gray-100 rounded flex-1 animate-pulse" />
            <div className="h-4 bg-gray-100 rounded w-24 animate-pulse flex-shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Section header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {/* Live indicator */}
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Recent Activity
          </h3>
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded ring-1 ring-emerald-200">
            Live
          </span>
        </div>
        <span className="text-xs text-gray-400">{events.length} events</span>
      </div>

      {/* Empty state */}
      {events.length === 0 && (
        <p className="text-sm text-gray-500 py-8 text-center">
          No recent activity to display.
        </p>
      )}

      {/* Event rows — spacious but compact; no border dividers */}
      <div className="space-y-0.5">
        {events.map((event) => {
          const icon       = EVENT_ICON[event.eventType];
          const parts      = describeEventParts(event);
          const isPurchase = event.eventType === 'purchase';

          return (
            <div
              key={event.eventId}
              className="flex items-center gap-3 py-2 px-2.5 -mx-2.5 rounded-lg hover:bg-gray-50 transition-all duration-200 cursor-default"
            >
              {/* Zone 1 — Icon with colored bg */}
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                  icon?.className ?? 'bg-gray-100 text-gray-500'
                }`}
              >
                {icon?.char ?? '·'}
              </span>

              {/* Zone 2 + 3 — Badge and entity grouped */}
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap flex-shrink-0 ${
                    EVENT_BADGE[event.eventType] ?? 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {EVENT_LABEL[event.eventType] ?? event.eventType}
                </span>

                <span
                  className={`text-sm truncate ${
                    isPurchase ? 'text-gray-900 font-medium' : 'text-gray-500'
                  }`}
                >
                  {parts.main}
                  {parts.amount && (
                    <span className="text-emerald-600 font-semibold"> · {parts.amount}</span>
                  )}
                </span>
              </div>

              {/* Zone 4 — Timestamp */}
              <span className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0 tabular-nums">
                {formatDateTime(event.timestamp)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

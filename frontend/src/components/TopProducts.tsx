import { TopProduct } from '../lib/api';

interface TopProductsProps {
  products:     TopProduct[];
  loading?:     boolean;
  // periodLabel: human-readable period shown in card header (e.g. "Last 30 days")
  periodLabel?: string;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style:              'currency',
    currency:           'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function TopProducts({ products, loading, periodLabel }: TopProductsProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-5 pt-5 pb-4 border-b border-gray-100 flex items-center justify-between">
          <div className="h-4 bg-gray-200 rounded w-40 animate-pulse" />
          <div className="h-3 bg-gray-200 rounded w-24 animate-pulse" />
        </div>
        <div className="px-5 py-2.5 border-b border-gray-50">
          <div className="h-3 bg-gray-100 rounded w-full animate-pulse" />
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="px-5 py-3 flex items-center gap-4 border-b border-gray-50 last:border-0">
            <div className="h-4 bg-gray-100 rounded w-5 animate-pulse" />
            <div className="flex-1 h-3.5 bg-gray-200 rounded animate-pulse" />
            <div className="h-4 bg-gray-200 rounded w-16 animate-pulse" />
            <div className="h-3 bg-gray-100 rounded w-14 animate-pulse" />
            <div className="h-2 bg-gray-100 rounded-full w-24 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  const totalRevenue = products.reduce((sum, p) => sum + p.revenue, 0);
  const maxRevenue   = products.length > 0 ? products[0].revenue : 1;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm transition-all duration-200 hover:shadow-md hover:border-gray-300">

      {/* Card header — title left, active period label right */}
      <div className="px-5 pt-5 pb-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Top Products by Revenue
        </h3>
        {periodLabel && (
          <span className="text-xs text-gray-500">{periodLabel}</span>
        )}
      </div>

      {/* Table column headers — same grid as data rows for alignment */}
      <div className="px-5 py-2.5 grid grid-cols-[2rem_1fr_7rem_5rem_9rem] gap-4 border-b border-gray-50">
        <span className="text-xs text-gray-500">#</span>
        <span className="text-xs text-gray-500">Product</span>
        <span className="text-xs text-gray-500 text-right">Revenue</span>
        <span className="text-xs text-gray-500 text-right">Orders</span>
        <span className="text-xs text-gray-500">Share</span>
      </div>

      {/* Rows */}
      <div className="divide-y divide-gray-50">
        {products.length === 0 ? (
          <p className="text-sm text-gray-400 py-8 text-center px-5">
            No purchase data in this period.
          </p>
        ) : (
          products.map((product, index) => {
            const share = totalRevenue > 0
              ? (product.revenue / totalRevenue) * 100
              : 0;

            return (
              <div
                key={product.productId}
                className="px-5 py-3 grid grid-cols-[2rem_1fr_7rem_5rem_9rem] gap-4 items-center hover:bg-gray-50/60 transition-colors duration-150"
              >
                {/* Rank */}
                <span className="text-xs font-medium text-gray-400 tabular-nums text-right">
                  {index + 1}
                </span>

                {/* Product name */}
                <span className="text-sm font-medium text-gray-800 truncate">
                  {product.productName}
                </span>

                {/* Revenue */}
                <span className="text-sm font-bold text-gray-900 tabular-nums text-right">
                  {formatCurrency(product.revenue)}
                </span>

                {/* Order count */}
                <span className="text-xs text-gray-500 tabular-nums text-right">
                  {product.orderCount} orders
                </span>

                {/* Share: bar (relative to #1) + % of total */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-500"
                      style={{ width: `${(product.revenue / maxRevenue) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 tabular-nums w-9 text-right flex-shrink-0">
                    {share.toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

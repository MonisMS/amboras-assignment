'use client';

import useSWR from 'swr';
import {
  api,
  OverviewData,
  TopProductsData,
  RecentActivityData,
  RevenueTrendData,
} from '../lib/api';

// Overview and top-products refresh every 30 s — matches the Redis TTL so
// each refresh always gets fresh data from the backend.
const OVERVIEW_REFRESH_MS = 30_000;
const TOP_PRODUCTS_REFRESH_MS = 30_000;

// Recent activity refreshes more frequently to feel live.
const ACTIVITY_REFRESH_MS = 10_000;

export function useOverview() {
  return useSWR<OverviewData>('overview', () => api.getOverview(), {
    refreshInterval: OVERVIEW_REFRESH_MS,
    revalidateOnFocus: false,
  });
}

export function useTopProducts(from?: string, to?: string) {
  // The cache key includes the date range so a filter change triggers a fresh fetch.
  return useSWR<TopProductsData>(
    ['top-products', from ?? '', to ?? ''],
    () => api.getTopProducts(from, to),
    {
      refreshInterval: TOP_PRODUCTS_REFRESH_MS,
      revalidateOnFocus: false,
    },
  );
}

export function useRecentActivity() {
  return useSWR<RecentActivityData>(
    'recent-activity',
    () => api.getRecentActivity(),
    {
      refreshInterval: ACTIVITY_REFRESH_MS,
      revalidateOnFocus: false,
    },
  );
}

export function useRevenueTrend() {
  return useSWR<RevenueTrendData>(
    'revenue-trend',
    () => api.getRevenueTrend(),
    {
      refreshInterval: OVERVIEW_REFRESH_MS,
      revalidateOnFocus: false,
    },
  );
}

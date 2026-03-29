// ---------------------------------------------------------------------------
// Shared response types
// ---------------------------------------------------------------------------

export interface RevenueBreakdown {
  today: number;
  thisWeek: number;
  thisMonth: number;
}

export interface OverviewData {
  revenue: RevenueBreakdown;
  events: Record<string, number>;
  conversionRate: number;
  totalOrders: number;
}

export interface TopProduct {
  productId: string;
  productName: string;
  revenue: number;
  orderCount: number;
}

export interface TopProductsData {
  products: TopProduct[];
}

export interface RecentEvent {
  eventId: string;
  eventType: string;
  timestamp: string;
  data: Record<string, unknown>;
}

export interface RecentActivityData {
  events: RecentEvent[];
}

export interface TrendPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface RevenueTrendData {
  trend: TrendPoint[];
}

export interface LoginResponse {
  accessToken: string;
  store: { id: string; name: string };
}

// ---------------------------------------------------------------------------
// HTTP client
// ---------------------------------------------------------------------------

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  if (res.status === 401) {
    // Only redirect if a token exists — that means the session expired mid-use.
    // If there is no token, this is a login failure; let the caller handle it.
    if (getToken()) {
      localStorage.removeItem('token');
      localStorage.removeItem('store');
      window.location.href = '/login';
      throw new Error('Session expired');
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { message?: string }).message ?? `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// API methods
// ---------------------------------------------------------------------------

export const api = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getOverview: () =>
    request<OverviewData>('/analytics/overview'),

  getTopProducts: (from?: string, to?: string) => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const qs = params.toString();
    return request<TopProductsData>(
      `/analytics/top-products${qs ? `?${qs}` : ''}`,
    );
  },

  getRecentActivity: () =>
    request<RecentActivityData>('/analytics/recent-activity'),

  getRevenueTrend: () =>
    request<RevenueTrendData>('/analytics/revenue-trend'),
};

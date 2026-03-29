import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import Redis from 'ioredis';

// ---------------------------------------------------------------------------
// Response shape interfaces
// ---------------------------------------------------------------------------

export interface RevenueBreakdown {
  today: number;
  thisWeek: number;
  thisMonth: number;
}

export interface OverviewResponse {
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

export interface TopProductsResponse {
  products: TopProduct[];
}

export interface RecentEvent {
  eventId: string;
  eventType: string;
  timestamp: string;
  data: Record<string, unknown>;
}

export interface RecentActivityResponse {
  events: RecentEvent[];
}

export interface TrendPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface RevenueTrendResponse {
  trend: TrendPoint[];
}

// ---------------------------------------------------------------------------
// Cache TTLs (seconds)
// ---------------------------------------------------------------------------
const OVERVIEW_TTL = 30;
const TOP_PRODUCTS_TTL = 60;

@Injectable()
export class AnalyticsService implements OnModuleDestroy {
  private readonly logger = new Logger(AnalyticsService.name);
  private redis: Redis | null = null;

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {
    const redisUrl = this.configService.get<string>('REDIS_URL');

    if (redisUrl) {
      this.redis = new Redis(redisUrl, { lazyConnect: true });

      this.redis
        .connect()
        .then(() => this.logger.log('Redis connected — caching enabled'))
        .catch((err: Error) => {
          this.logger.warn(`Redis unavailable (${err.message}) — falling back to no cache`);
          this.redis = null;
        });

      this.redis.on('error', (err: Error) => {
        this.logger.warn(`Redis error: ${err.message}`);
      });
    } else {
      this.logger.log('REDIS_URL not set — caching disabled');
    }
  }

  onModuleDestroy() {
    this.redis?.disconnect();
  }

  // -------------------------------------------------------------------------
  // Cache helpers
  // -------------------------------------------------------------------------

  private async getCached<T>(
    key: string,
    ttlSeconds: number,
    compute: () => Promise<T>,
  ): Promise<T> {
    if (this.redis) {
      try {
        const raw = await this.redis.get(key);
        if (raw) {
          return JSON.parse(raw) as T;
        }
        const result = await compute();
        await this.redis.setex(key, ttlSeconds, JSON.stringify(result));
        return result;
      } catch {
        // Redis hiccup — fall through to direct compute
      }
    }
    return compute();
  }

  // -------------------------------------------------------------------------
  // GET /api/v1/analytics/overview
  //
  // Two queries:
  //   1. Revenue aggregation — only scans purchase rows via the partial index.
  //      Uses PostgreSQL FILTER clauses to compute today / week / month in a
  //      single table pass instead of three separate queries.
  //   2. Event-type counts — group by event_type, one row per type.
  // -------------------------------------------------------------------------

  async getOverview(storeId: string): Promise<OverviewResponse> {
    const cacheKey = `analytics:overview:${storeId}`;

    return this.getCached(cacheKey, OVERVIEW_TTL, async () => {
      const [revenueRow] = await this.dataSource.query<
        {
          revenue_today: string;
          revenue_this_week: string;
          revenue_this_month: string;
          total_orders: string;
        }[]
      >(
        `
        SELECT
          COALESCE(
            SUM((data->>'amount')::numeric) FILTER (
              WHERE timestamp >= CURRENT_DATE
            ), 0
          ) AS revenue_today,
          COALESCE(
            SUM((data->>'amount')::numeric) FILTER (
              WHERE timestamp >= date_trunc('week', CURRENT_TIMESTAMP)
            ), 0
          ) AS revenue_this_week,
          COALESCE(
            SUM((data->>'amount')::numeric) FILTER (
              WHERE timestamp >= date_trunc('month', CURRENT_TIMESTAMP)
            ), 0
          ) AS revenue_this_month,
          COUNT(*)::text AS total_orders
        FROM events
        WHERE store_id = $1
          AND event_type = 'purchase'
        `,
        [storeId],
      );

      const eventRows = await this.dataSource.query<
        { event_type: string; count: string }[]
      >(
        `
        SELECT event_type, COUNT(*)::text AS count
        FROM events
        WHERE store_id = $1
        GROUP BY event_type
        `,
        [storeId],
      );

      const events = eventRows.reduce<Record<string, number>>((acc, row) => {
        acc[row.event_type] = Number(row.count);
        return acc;
      }, {});

      const pageViews = events['page_view'] ?? 0;
      const totalOrders = Number(revenueRow.total_orders);
      const conversionRate = pageViews > 0 ? totalOrders / pageViews : 0;

      return {
        revenue: {
          today: Number(revenueRow.revenue_today),
          thisWeek: Number(revenueRow.revenue_this_week),
          thisMonth: Number(revenueRow.revenue_this_month),
        },
        events,
        conversionRate: Math.round(conversionRate * 10000) / 10000,
        totalOrders,
      };
    });
  }

  // -------------------------------------------------------------------------
  // GET /api/v1/analytics/top-products?from=&to=
  //
  // Groups purchase events by product_id, sums revenue, orders by revenue
  // descending, returns top 10.  Optional date range uses parameterised
  // values — never string interpolation — to prevent injection.
  // -------------------------------------------------------------------------

  async getTopProducts(
    storeId: string,
    from?: string,
    to?: string,
  ): Promise<TopProductsResponse> {
    const cacheKey = `analytics:top-products:${storeId}:${from ?? ''}:${to ?? ''}`;

    return this.getCached(cacheKey, TOP_PRODUCTS_TTL, async () => {
      const params: (string | Date)[] = [storeId];
      const conditions: string[] = [`store_id = $1`, `event_type = 'purchase'`];

      if (from) {
        params.push(new Date(`${from}T00:00:00.000Z`));
        conditions.push(`timestamp >= $${params.length}`);
      }
      if (to) {
        // Make `to` inclusive of the full day: use midnight of the *next* day
        // with a strict less-than, so events on the `to` date are included.
        const nextDay = new Date(`${to}T00:00:00.000Z`);
        nextDay.setUTCDate(nextDay.getUTCDate() + 1);
        params.push(nextDay);
        conditions.push(`timestamp < $${params.length}`);
      }

      const rows = await this.dataSource.query<
        { product_id: string; product_name: string; revenue: string; order_count: string }[]
      >(
        `
        SELECT
          data->>'product_id'   AS product_id,
          MAX(data->>'product_name') AS product_name,
          SUM((data->>'amount')::numeric) AS revenue,
          COUNT(*)::text        AS order_count
        FROM events
        WHERE ${conditions.join(' AND ')}
        GROUP BY data->>'product_id'
        ORDER BY revenue DESC
        LIMIT 10
        `,
        params,
      );

      return {
        products: rows.map((row) => ({
          productId: row.product_id,
          productName: row.product_name ?? row.product_id,
          revenue: Number(row.revenue),
          orderCount: Number(row.order_count),
        })),
      };
    });
  }

  // -------------------------------------------------------------------------
  // GET /api/v1/analytics/recent-activity
  //
  // Not cached — the value of this endpoint is precisely its freshness.
  // The (store_id, timestamp DESC) index makes this a fast index-only scan.
  // -------------------------------------------------------------------------

  async getRecentActivity(storeId: string): Promise<RecentActivityResponse> {
    const rows = await this.dataSource.query<
      {
        event_id: string;
        event_type: string;
        timestamp: string;
        data: Record<string, unknown>;
      }[]
    >(
      `
      SELECT event_id, event_type, timestamp, data
      FROM events
      WHERE store_id = $1
      ORDER BY timestamp DESC
      LIMIT 20
      `,
      [storeId],
    );

    return {
      events: rows.map((row) => ({
        eventId: row.event_id,
        eventType: row.event_type,
        timestamp: row.timestamp,
        data: row.data,
      })),
    };
  }

  // -------------------------------------------------------------------------
  // GET /api/v1/analytics/revenue-trend
  //
  // Returns daily revenue for the last 14 days.  Days with no purchases are
  // filled with zero so the frontend chart always has a complete, gapless
  // series to render.
  // -------------------------------------------------------------------------

  async getRevenueTrend(storeId: string): Promise<RevenueTrendResponse> {
    const cacheKey = `analytics:revenue-trend:${storeId}`;

    return this.getCached(cacheKey, 30, async () => {
      const rows = await this.dataSource.query<
        { date: string; revenue: string; orders: string }[]
      >(
        `
        SELECT
          DATE(timestamp)::text          AS date,
          SUM((data->>'amount')::numeric) AS revenue,
          COUNT(*)::text                 AS orders
        FROM events
        WHERE store_id = $1
          AND event_type = 'purchase'
          AND timestamp >= CURRENT_DATE - INTERVAL '13 days'
        GROUP BY DATE(timestamp)
        ORDER BY date ASC
        `,
        [storeId],
      );

      // Index rows by date so we can fill gaps efficiently
      const byDate = new Map(rows.map((r) => [r.date, r]));

      const trend: TrendPoint[] = [];
      for (let daysAgo = 13; daysAgo >= 0; daysAgo--) {
        const d = new Date();
        d.setDate(d.getDate() - daysAgo);
        const dateStr = d.toISOString().split('T')[0];
        const row = byDate.get(dateStr);

        trend.push({
          date:    dateStr,
          revenue: row ? Number(row.revenue) : 0,
          orders:  row ? Number(row.orders)  : 0,
        });
      }

      return { trend };
    });
  }
}

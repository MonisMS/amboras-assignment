# Store Analytics Dashboard

A real-time analytics dashboard for Amboras store owners. Built with Next.js, NestJS, PostgreSQL, and Redis.

## Demo Accounts

| Store | Email | Password |
|---|---|---|
| Tech Gadgets Store | demo@techstore.com | password123 |
| Fashion Hub | demo@fashionhub.com | password123 |

Logging in with each account shows completely separate data — this demonstrates the multi-tenancy model.

---

## Setup Instructions

### Prerequisites

- Node.js 18+
- Docker (used to run PostgreSQL and Redis)

### 1. Start infrastructure

```bash
docker compose up -d
```

This starts PostgreSQL on `localhost:5432` and Redis on `localhost:6379`.

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run seed        # creates tables, indexes, and inserts 16,000 demo events
npm run start:dev   # starts on http://localhost:3001
```

### 3. Frontend

Open a new terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev         # starts on http://localhost:3000
```

### 4. Open the app

Navigate to [http://localhost:3000](http://localhost:3000) and sign in with a demo account.

---

## Architecture Decisions

### Data Aggregation Strategy

**Decision:** Query the raw `events` table directly using PostgreSQL's `FILTER` clause, backed by targeted composite and partial indexes.

**Why:** A single `FILTER`-based query lets PostgreSQL compute today / this week / this month revenue in one pass over the purchase rows — no three separate queries, no application-side aggregation. Combined with a partial index that only covers purchase events, the planner never touches page_view or cart rows when answering revenue questions.

```sql
SELECT
  SUM(amount) FILTER (WHERE timestamp >= CURRENT_DATE)               AS today,
  SUM(amount) FILTER (WHERE timestamp >= date_trunc('week', NOW()))  AS this_week,
  SUM(amount) FILTER (WHERE timestamp >= date_trunc('month', NOW())) AS this_month
FROM events
WHERE store_id = $1 AND event_type = 'purchase'
```

**Trade-offs:**

| What we gain | What we sacrifice |
|---|---|
| Simple — no background jobs, no extra tables | Degrades past ~50–100M rows without pre-aggregation |
| Flexible — arbitrary date ranges without schema changes | Every cache miss hits the raw table |
| Indexes created automatically by TypeORM on startup | Cannot achieve sub-10ms queries at 500M+ rows |

**What I would do at true scale:** Maintain a `daily_revenue_summary (store_id, date, revenue, order_count)` table updated by a PostgreSQL trigger on each insert. The overview endpoint reads from this tiny table — the query becomes a point lookup regardless of how many raw events exist.

---

### Real-time vs. Batch Processing

**Decision:** Polling. The frontend auto-refreshes every 30 seconds for overview and top-products, every 10 seconds for recent activity.

**Why:** Analytics dashboards tolerate a 30-second lag. A purchase that happened 10 seconds ago will appear on the next refresh — that is entirely acceptable for a business metrics view. WebSockets add meaningful complexity: connection lifecycle management, authentication on the socket layer, reconnection logic, and sticky session requirements behind a load balancer.

**Trade-offs:**

| What we gain | What we sacrifice |
|---|---|
| Stateless HTTP — works behind any load balancer or CDN | 30-second data lag |
| SWR handles deduplication, error retry, and background revalidation | Cannot support "live visitor count" without a persistent connection |
| Zero server-side socket management | |

**If real-time were a hard requirement:** Use Server-Sent Events (SSE) via NestJS `@Sse()`. SSE is one-directional (server → client), works over standard HTTP/2, and is sufficient for pushing metric updates — it does not require the full bidirectional overhead of WebSockets.

---

### Multi-Tenancy Security

**Decision:** `store_id` is embedded in the JWT payload at login time. Every analytics query uses that value as a mandatory `WHERE store_id = $1` clause. The value never comes from the request body or query string.

**Why:** The token is signed with the server secret. A user cannot forge or modify their `store_id` without invalidating the signature. This means the security boundary is enforced at the authentication layer, not in application logic — there is no code path where a store owner can accidentally or intentionally read another store's data.

**Trade-offs:**

| What we gain | What we sacrifice |
|---|---|
| Zero cross-tenant data leakage — `store_id` is unforgeable | Store scope is fixed at login; switching stores requires re-authentication |
| No extra database lookup per request | No server-side token revocation in this demo (noted in limitations) |

---

### Caching Strategy

**Decision:** `ioredis` used directly in the analytics service. Overview cached for 30 seconds; top-products cached for 60 seconds; recent activity not cached.

**Why:** The overview and top-products queries aggregate thousands of rows. Caching the computed result means repeat visits — which are common; a store owner refreshes their dashboard many times per day — return instantly from Redis without touching PostgreSQL. Recent activity is excluded because its purpose is precisely to show what just happened.

The service connects to Redis at startup. If Redis is unavailable, it logs a warning and falls through to running the query directly — no crash, no silent failure.

**Trade-offs:**

| What we gain | What we sacrifice |
|---|---|
| Cached requests return in <5ms | Revenue figures can be up to 30 seconds stale |
| Significantly reduced PostgreSQL load under concurrent access | No active cache invalidation — a purchase during a cache window appears on the next TTL expiry |

---

### Revenue Trend Endpoint

A fourth endpoint (`GET /api/v1/analytics/revenue-trend`) returns daily revenue for the last 14 days with zero-filled gaps. This powers the area chart on the dashboard — the most useful view for a store owner who wants to know whether their business is growing week-on-week, not just what the current balance is. Missing days (no purchases) are filled with `0` in the service layer so the chart always renders a complete, gapless series.

---

### Frontend Data Fetching

**Decision:** SWR with per-hook `refreshInterval`.

**Why:** SWR's stale-while-revalidate model is a natural fit for a dashboard: it shows the last known data immediately on revisit (no loading spinner on navigation), revalidates in the background, deduplicates simultaneous requests to the same key, and retries automatically on error. The cache key for top-products includes the date range parameters, so changing the filter triggers an immediate fresh fetch.

---

### Performance Optimizations

1. **Three database indexes** on the `events` table, created automatically by TypeORM on startup:
   - `(store_id, timestamp DESC)` — covers all time-range queries
   - `(store_id, event_type)` — covers event-type count aggregations
   - `(store_id, timestamp) WHERE event_type = 'purchase'` — partial index; revenue queries only scan ~10% of the table, ignoring all non-purchase rows entirely
2. **Redis caching** — overview (30s TTL), top-products (60s TTL), and revenue-trend (30s TTL) avoid repeated aggregation queries. If Redis is unavailable, the service falls back to direct DB queries silently.
3. **Parameterised SQL** — all queries use `$1`, `$2` placeholders; no string interpolation; PostgreSQL caches query plans; zero SQL injection surface.
4. **JSONB `data` column** — avoids a wide table with dozens of nullable columns for event-specific fields; new event types require no schema migration.
5. **Batch inserts in seed** — 16,000 events inserted in batches of 500 using `QueryBuilder.insert()`, bypassing the ORM `save()` upsert path for maximum throughput.

---

## Known Limitations

- **No token revocation.** Logging out removes the token from localStorage but the JWT remains valid server-side until expiry. A production system would maintain a Redis set of invalidated JTIs checked on every request.
- **`synchronize: true` in TypeORM.** Suitable for development; in production this would be replaced with versioned migrations to prevent accidental schema changes on deploy.
- **No rate limiting on auth.** The `/auth/login` endpoint has no brute-force protection. Production would use `@nestjs/throttler`.
- **Fixed 20-event limit on recent activity.** There is no pagination. Production would use cursor-based pagination.
- **Cache invalidation is TTL-only.** A purchase that arrives during a cached window will not appear until the TTL expires. An event-driven cache invalidation strategy (publishing to a Redis pub/sub channel on insert) would fix this.
- **Single-region PostgreSQL.** At high write volume the events table would need partitioning by `store_id` and `timestamp` to keep index sizes manageable.

---

## What I Would Improve With More Time

1. **Pre-aggregated summary tables** with a trigger-maintained `daily_revenue_summary` — constant-time revenue queries at any event volume.
2. **Server-Sent Events for live activity** — push new events to connected dashboards as they are inserted rather than polling.
3. **Product name resolution** — a `products` table joined to events so top-products shows real names even if the event data changes.
4. **JWT revocation via Redis JTI blocklist** — proper, immediate logout.
5. **Unit + e2e tests** — service-level tests for the aggregation queries (edge cases: zero events, single event type, no purchases in a period) and end-to-end tests for the auth flow.
6. **`@nestjs/throttler`** rate limiting on the login endpoint.
7. **Table partitioning** on `events (store_id, timestamp)` for multi-hundred-million row scale.

---

## Time Spent

Approximately 3 hours — backend and core frontend first, then UI polish and the revenue trend addition.

---

## Video Walkthrough

https://www.loom.com/share/66485a1f2b2840839cae94f522e7aca8

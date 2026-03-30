import 'reflect-metadata';
import { randomUUID } from 'crypto';
import * as dotenv from 'dotenv';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { Store } from '../entities/store.entity';
import { User } from '../entities/user.entity';
import { Event } from '../entities/event.entity';

dotenv.config();

// ---------------------------------------------------------------------------
// Database connection
// ---------------------------------------------------------------------------

const dataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Store, User, Event],
  synchronize: true, // creates / updates tables and indexes
});

// ---------------------------------------------------------------------------
// Store catalogue
// ---------------------------------------------------------------------------

interface Product {
  id: string;
  name: string;
  price: number;
}

const CATALOGUE: Record<string, Product[]> = {
  store_tech: [
    { id: 'prod_t01', name: 'Wireless Headphones',     price: 89.99 },
    { id: 'prod_t02', name: 'Mechanical Keyboard',     price: 129.99 },
    { id: 'prod_t03', name: 'USB-C Hub 7-in-1',        price: 49.99 },
    { id: 'prod_t04', name: 'Webcam 1080p',             price: 69.99 },
    { id: 'prod_t05', name: 'LED Desk Lamp',            price: 34.99 },
    { id: 'prod_t06', name: 'Mouse Pad XL',             price: 19.99 },
    { id: 'prod_t07', name: 'Laptop Stand Aluminium',  price: 44.99 },
    { id: 'prod_t08', name: 'Magnetic Phone Stand',    price: 14.99 },
    { id: 'prod_t09', name: 'Cable Management Kit',    price: 24.99 },
    { id: 'prod_t10', name: 'Monitor Light Bar',       price: 59.99 },
  ],
  store_fashion: [
    { id: 'prod_f01', name: 'Classic White Tee',       price: 29.99 },
    { id: 'prod_f02', name: 'Slim Fit Jeans',          price: 79.99 },
    { id: 'prod_f03', name: 'Genuine Leather Belt',    price: 39.99 },
    { id: 'prod_f04', name: 'Canvas Sneakers',         price: 64.99 },
    { id: 'prod_f05', name: 'Merino Wool Beanie',      price: 24.99 },
    { id: 'prod_f06', name: 'Linen Summer Shirt',      price: 54.99 },
    { id: 'prod_f07', name: 'Chino Pants',             price: 69.99 },
    { id: 'prod_f08', name: 'Cotton Socks 3-Pack',     price: 14.99 },
    { id: 'prod_f09', name: 'Leather Card Wallet',     price: 49.99 },
    { id: 'prod_f10', name: 'Denim Jacket',            price: 99.99 },
  ],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Weighted random pick — index 0 is the most popular product
const PRODUCT_WEIGHTS = [25, 20, 15, 10, 8, 7, 5, 4, 3, 3];

function weightedPick<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

// Returns a random timestamp within the last `daysBack` days
function randomTimestamp(daysBack: number): Date {
  const now = Date.now();
  const oldest = now - daysBack * 24 * 60 * 60 * 1000;
  return new Date(oldest + Math.random() * (now - oldest));
}

// ---------------------------------------------------------------------------
// Event generation
// ---------------------------------------------------------------------------

const EVENT_DISTRIBUTION = [
  { type: 'page_view',          weight: 48 },
  { type: 'add_to_cart',        weight: 24 },
  { type: 'remove_from_cart',   weight:  6 },
  { type: 'checkout_started',   weight: 12 },
  { type: 'purchase',           weight: 10 },
];
const EVENT_WEIGHTS = EVENT_DISTRIBUTION.map((e) => e.weight);

function buildEventData(
  eventType: string,
  product: Product,
): Record<string, unknown> {
  switch (eventType) {
    case 'page_view':
      return { url: `/products/${product.id}`, referrer: 'google.com' };

    case 'add_to_cart':
    case 'remove_from_cart':
    case 'checkout_started':
      return { product_id: product.id, product_name: product.name };

    case 'purchase':
      return {
        product_id:   product.id,
        product_name: product.name,
        // ±5% price variance to simulate discounts / promotions
        amount:   Number((product.price * randomBetween(0.95, 1.05)).toFixed(2)),
        currency: 'USD',
      };

    default:
      return {};
  }
}

function generateEvents(storeId: string, count: number): Partial<Event>[] {
  const products = CATALOGUE[storeId];
  const events: Partial<Event>[] = [];

  for (let i = 0; i < count; i++) {
    const { type } = weightedPick(EVENT_DISTRIBUTION, EVENT_WEIGHTS);
    const product = weightedPick(products, PRODUCT_WEIGHTS);

    events.push({
      id:        randomUUID(),
      storeId,
      eventType: type,
      timestamp: randomTimestamp(30),
      data:      buildEventData(type, product),
    });
  }

  return events;
}

// Ensures dashboard cards are never empty right after a seed run.
// We inject one guaranteed purchase for each of the last 7 days,
// including today.
function guaranteedRecentPurchases(storeId: string): Partial<Event>[] {
  const products = CATALOGUE[storeId];
  const events: Partial<Event>[] = [];

  for (let daysAgo = 0; daysAgo <= 6; daysAgo++) {
    const product = weightedPick(products, PRODUCT_WEIGHTS);
    const timestamp = new Date();
    timestamp.setHours(12, 0, 0, 0);
    timestamp.setDate(timestamp.getDate() - daysAgo);

    events.push({
      id: randomUUID(),
      storeId,
      eventType: 'purchase',
      timestamp,
      data: buildEventData('purchase', product),
    });
  }

  return events;
}

// ---------------------------------------------------------------------------
// Main seed
// ---------------------------------------------------------------------------

async function seed() {
  await dataSource.initialize();
  console.log('Connected to database');

  // Wipe existing data so the seed is idempotent
  await dataSource.query('TRUNCATE TABLE events, users, stores CASCADE');
  console.log('Cleared existing data');

  // Stores
  await dataSource.getRepository(Store).save([
    { id: 'store_tech',    name: 'Tech Gadgets Store' },
    { id: 'store_fashion', name: 'Fashion Hub' },
  ]);
  console.log('Created stores');

  // Users — one per store, same password for demo convenience
  const passwordHash = await bcrypt.hash('password123', 10);
  await dataSource.getRepository(User).save([
    { email: 'demo@techstore.com',   passwordHash, storeId: 'store_tech' },
    { email: 'demo@fashionhub.com',  passwordHash, storeId: 'store_fashion' },
  ]);
  console.log('Created users');

  // Events — 8 000 per store, inserted in batches of 500
  const EVENTS_PER_STORE = 8000;
  const BATCH_SIZE = 500;

  for (const storeId of ['store_tech', 'store_fashion']) {
    console.log(`\nGenerating ${EVENTS_PER_STORE} events for ${storeId}...`);
    const events = generateEvents(storeId, EVENTS_PER_STORE);
    events.push(...guaranteedRecentPurchases(storeId));

    for (let offset = 0; offset < events.length; offset += BATCH_SIZE) {
      const batch = events.slice(offset, offset + BATCH_SIZE);
      await dataSource
        .createQueryBuilder()
        .insert()
        .into(Event)
        .values(batch)
        .execute();

      const done = Math.min(offset + BATCH_SIZE, events.length);
      process.stdout.write(`\r  ${done} / ${EVENTS_PER_STORE} inserted`);
    }

    console.log('  done');
  }

  console.log('\n-----------------------------------');
  console.log('Seed complete. Demo accounts:');
  console.log('  demo@techstore.com   / password123  (Tech Gadgets Store)');
  console.log('  demo@fashionhub.com  / password123  (Fashion Hub)');
  console.log('-----------------------------------\n');

  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

// Composite index covering all store-scoped time-range queries
@Index('idx_events_store_timestamp', ['storeId', 'timestamp'])
// Composite index for event-type breakdowns
@Index('idx_events_store_type', ['storeId', 'eventType'])
// Partial index — only indexes purchase rows, used by all revenue queries
@Index('idx_events_purchase', ['storeId', 'timestamp'], {
  where: `"event_type" = 'purchase'`,
})
@Entity('events')
export class Event {
  @PrimaryColumn({ name: 'event_id' })
  id: string;

  @Column({ name: 'store_id' })
  storeId: string;

  @Column({ name: 'event_type' })
  eventType: string;

  @Column({ type: 'timestamptz' })
  timestamp: Date;

  // Flexible JSONB payload — structure varies by event type:
  //   page_view:        { url, referrer }
  //   add_to_cart:      { product_id, product_name }
  //   remove_from_cart: { product_id, product_name }
  //   checkout_started: { product_id, product_name }
  //   purchase:         { product_id, product_name, amount, currency }
  @Column({ type: 'jsonb', default: {} })
  data: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

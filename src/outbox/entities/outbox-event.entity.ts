import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import type { ProjectMemberAddedPayload } from '../outbox-event.types.js';

@Entity('outbox_events')
export class OutboxEventEntity {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  @Column({ name: 'event_type', type: 'text' })
  eventType: string;

  @Column({ type: 'jsonb' })
  payload: ProjectMemberAddedPayload;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt: Date | null;
}

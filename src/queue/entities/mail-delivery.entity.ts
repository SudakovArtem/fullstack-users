import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('mail_deliveries')
export class MailDeliveryEntity {
  @PrimaryColumn({ name: 'invitation_id', type: 'uuid' })
  invitationId: string;

  @Column({ name: 'message_id', type: 'text' })
  messageId: string;

  @CreateDateColumn({ name: 'sent_at', type: 'timestamptz' })
  sentAt: Date;
}

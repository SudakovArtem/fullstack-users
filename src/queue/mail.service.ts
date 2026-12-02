import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MailDeliveryEntity } from './entities/mail-delivery.entity.js';

export type MailResult = {
  messageId: string;
  sentAt: string;
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @InjectRepository(MailDeliveryEntity)
    private readonly mailDeliveryRepository: Repository<MailDeliveryEntity>,
  ) {}

  async sendInvitation(
    invitationId: string,
    email: string,
  ): Promise<MailResult> {
    const { raw } = await this.mailDeliveryRepository
      .createQueryBuilder()
      .insert()
      .values({ invitationId, messageId: `msg-${invitationId}` })
      .orIgnore()
      .returning(['invitationId'])
      .updateEntity(false)
      .execute();

    const delivery = await this.mailDeliveryRepository.findOneByOrFail({
      invitationId,
    });

    const inserted = Array.isArray(raw) && raw.length > 0;
    const status = inserted ? 'email sent' : 'email skipped (already sent)';
    const sentAt = delivery.sentAt.toISOString();

    this.logger.log(
      `${status} invitationId=${invitationId} email=${email} sentAt=${sentAt}`,
    );

    return { messageId: delivery.messageId, sentAt };
  }
}
